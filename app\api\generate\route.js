import QRCode from 'qrcode';
import sharp from 'sharp';
import crypto from 'crypto';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);

    if (!body || !body.text || typeof body.text !== 'string' || !body.text.trim()) {
      return new Response(JSON.stringify({ error: 'Empty text is not allowed.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const {
      text,
      width = 300,
      margin = 4,
      colorDark = '#000000',
      colorLight = '#ffffff',
      errorCorrectionLevel = 'M',
      format = 'png',
      logo = null,
      logoSize = 20,
      shape = 'square',
      customText = '',
      customTextPosition = 'bottom',
      watermark = '',
      watermarkOpacity = 30,
      password = null
    } = body;

    // Validate width
    const validatedWidth = Math.min(Math.max(parseInt(width) || 300, 100), 1024);
    
    // Validate margin
    const validatedMargin = Math.min(Math.max(parseInt(margin) || 4, 0), 20);

    // Apply password protection if enabled
    let finalText = text;
    if (password && password.trim() !== '') {
      try {
        // Create a key from password
        const key = crypto.createHash('sha256').update(password).digest('base64').substr(0, 32);
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key), iv);
        
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        // Store IV with encrypted data
        finalText = `ENC:${iv.toString('hex')}:${encrypted}`;
      } catch (err) {
        console.error('Encryption error:', err);
        // Continue without encryption if it fails
        finalText = text;
      }
    }

    // QR Code generation
    const qrOptions = {
      width: validatedWidth,
      margin: validatedMargin,
      color: {
        dark: colorDark,
        light: colorLight
      },
      errorCorrectionLevel: errorCorrectionLevel
    };

    let dataUrl = await QRCode.toDataURL(finalText, qrOptions);
    
    // Apply logo if provided
    if (logo) {
      try {
        const qrBuffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        const logoBuffer = Buffer.from(logo, 'base64');
        
        // Calculate logo size (max 30% of QR code)
        const maxLogoSize = Math.floor(validatedWidth * 0.3);
        const requestedLogoSize = Math.floor(validatedWidth * (Math.min(logoSize, 30) / 100));
        const finalLogoSize = Math.min(requestedLogoSize, maxLogoSize);
        
        const resizedLogo = await sharp(logoBuffer)
          .resize(finalLogoSize, finalLogoSize, {
            fit: 'contain',
            background: { r: 255, g: 255, b: 255, alpha: 0 }
          })
          .png()
          .toBuffer();
        
        const qrWithLogo = await sharp(qrBuffer)
          .composite([{
            input: resizedLogo,
            gravity: 'center'
          }])
          .png()
          .toBuffer();
        
        dataUrl = `data:image/png;base64,${qrWithLogo.toString('base64')}`;
      } catch (err) {
        console.error('Logo addition error:', err);
        // Continue without logo if it fails
      }
    }

    // Apply shape modification if needed
    if (shape !== 'square' && dataUrl) {
      try {
        const imageBuffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        
        let shapeBuffer;
        if (shape === 'circle') {
          // Create a circular mask
          const circleSvg = Buffer.from(`
            <svg width="${validatedWidth}" height="${validatedWidth}">
              <defs>
                <mask id="circleMask">
                  <rect width="${validatedWidth}" height="${validatedWidth}" fill="white"/>
                  <circle cx="${validatedWidth/2}" cy="${validatedWidth/2}" r="${validatedWidth/2}" fill="black"/>
                </mask>
              </defs>
              <rect width="${validatedWidth}" height="${validatedWidth}" fill="white" mask="url(#circleMask)"/>
            </svg>
          `);
          
          shapeBuffer = await sharp(imageBuffer)
            .composite([{
              input: circleSvg,
              blend: 'dest-in'
            }])
            .png()
            .toBuffer();
          
          dataUrl = `data:image/png;base64,${shapeBuffer.toString('base64')}`;
        } else if (shape === 'rounded') {
          // Add rounded corners
          const roundedCornerSize = Math.floor(validatedWidth * 0.1);
          const roundedSvg = Buffer.from(`
            <svg width="${validatedWidth}" height="${validatedWidth}">
              <defs>
                <mask id="roundedMask">
                  <rect width="${validatedWidth}" height="${validatedWidth}" fill="white"/>
                  <rect x="${roundedCornerSize}" y="${roundedCornerSize}" 
                        width="${validatedWidth - 2 * roundedCornerSize}" 
                        height="${validatedWidth - 2 * roundedCornerSize}" 
                        rx="${roundedCornerSize}" ry="${roundedCornerSize}" 
                        fill="black"/>
                </mask>
              </defs>
              <rect width="${validatedWidth}" height="${validatedWidth}" fill="white" mask="url(#roundedMask)"/>
            </svg>
          `);
          
          shapeBuffer = await sharp(imageBuffer)
            .composite([{
              input: roundedSvg,
              blend: 'dest-in'
            }])
            .png()
            .toBuffer();
          
          dataUrl = `data:image/png;base64,${shapeBuffer.toString('base64')}`;
        }
      } catch (err) {
        console.error('Shape modification error:', err);
        // Continue with original shape if modification fails
      }
    }

    // Apply watermark if provided
    if (watermark && watermark.trim() !== '' && dataUrl) {
      try {
        const imageBuffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        
        // Create watermark text as SVG
        const watermarkSvg = Buffer.from(`
          <svg width="${validatedWidth}" height="${validatedWidth}">
            <text x="${validatedWidth - 10}" y="${validatedWidth - 10}" 
                  font-family="Arial" font-size="20" 
                  fill="${colorDark}" opacity="${(watermarkOpacity / 100).toFixed(2)}"
                  text-anchor="end" dominant-baseline="bottom">
              ${watermark.replace(/[<>&]/g, '')}
            </text>
          </svg>
        `);
        
        const watermarked = await sharp(imageBuffer)
          .composite([{
            input: watermarkSvg,
            gravity: 'southeast'
          }])
          .png()
          .toBuffer();
        
        dataUrl = `data:image/png;base64,${watermarked.toString('base64')}`;
      } catch (err) {
        console.error('Watermark addition error:', err);
        // Continue without watermark if it fails
      }
    }

    // Add custom text if provided
    if (customText && customText.trim() !== '' && dataUrl) {
      try {
        const imageBuffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        
        // Calculate text position
        let textY;
        switch (customTextPosition) {
          case 'top':
            textY = 30;
            break;
          case 'bottom':
            textY = validatedWidth - 20;
            break;
          default:
            textY = validatedWidth - 20;
        }
        
        // Create custom text as SVG
        const textSvg = Buffer.from(`
          <svg width="${validatedWidth}" height="${validatedWidth}">
            <text x="${validatedWidth/2}" y="${textY}" 
                  font-family="Arial" font-size="16" 
                  fill="${colorDark}" font-weight="bold"
                  text-anchor="middle" dominant-baseline="${customTextPosition === 'top' ? 'hanging' : 'bottom'}">
              ${customText.replace(/[<>&]/g, '')}
            </text>
          </svg>
        `);
        
        const textWithCustom = await sharp(imageBuffer)
          .composite([{
            input: textSvg
          }])
          .png()
          .toBuffer();
        
        dataUrl = `data:image/png;base64,${textWithCustom.toString('base64')}`;
      } catch (err) {
        console.error('Custom text addition error:', err);
        // Continue without custom text if it fails
      }
    }

    // Convert to requested format if not PNG
    if (format !== 'png' && dataUrl) {
      try {
        const imageBuffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        
        if (format === 'jpeg') {
          const jpegBuffer = await sharp(imageBuffer)
            .jpeg({ 
              quality: 90,
              mozjpeg: true
            })
            .toBuffer();
          dataUrl = `data:image/jpeg;base64,${jpegBuffer.toString('base64')}`;
        }
      } catch (err) {
        console.error('Format conversion error:', err);
        // Keep PNG if conversion fails
      }
    }

    // Calculate byte length
    const base64 = dataUrl.split(',')[1] || '';
    const byteLength = Buffer.from(base64, 'base64').length;

    return new Response(JSON.stringify({ 
      success: true,
      dataUrl, 
      byteLength,
      format: format,
      width: validatedWidth,
      height: validatedWidth
    }), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });

  } catch (err) {
    console.error('Code generation error:', err);
    
    // Determine if it's a QR code specific error
    let errorMessage = 'Server error during code generation';
    if (err.message && err.message.includes('QR code')) {
      errorMessage = 'Text too long for QR code. Please shorten the text.';
    }

    return new Response(JSON.stringify({ 
      success: false,
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Add a GET method to test if the API is working
export async function GET() {
  return new Response(JSON.stringify({ 
    status: 'ok',
    message: 'QR Code Generator API is running',
    version: '1.0.0',
    features: [
      'QR Code Generation',
      'Logo Embedding',
      'Custom Shapes',
      'Watermark Support',
      'Password Protection',
      'Multiple Formats'
    ]
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}
