$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$sourceDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'current-assets'
$publicDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'public'
$brandDir = Join-Path $publicDir 'brand'
$iconDir = Join-Path $publicDir 'icons'
$ogDir = Join-Path $publicDir 'og'
New-Item -ItemType Directory -Force -Path $brandDir, $iconDir, $ogDir | Out-Null

$typeDefinition = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

public static class GeetAssetBuilder
{
    private static void Configure(Graphics graphics)
    {
        graphics.CompositingQuality = CompositingQuality.HighQuality;
        graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
        graphics.SmoothingMode = SmoothingMode.HighQuality;
        graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
    }

    private static Bitmap Resize(Image source, int width, int height)
    {
        var bitmap = new Bitmap(width, height, PixelFormat.Format32bppArgb);
        bitmap.SetResolution(96, 96);
        using (var graphics = Graphics.FromImage(bitmap))
        {
            Configure(graphics);
            graphics.DrawImage(source, new Rectangle(0, 0, width, height), 0, 0, source.Width, source.Height, GraphicsUnit.Pixel);
        }
        return bitmap;
    }

    private static void FillRoundedRectangle(Graphics graphics, Brush brush, Rectangle rectangle, int radius)
    {
        int diameter = radius * 2;
        using (var path = new GraphicsPath())
        {
            path.AddArc(rectangle.X, rectangle.Y, diameter, diameter, 180, 90);
            path.AddArc(rectangle.Right - diameter, rectangle.Y, diameter, diameter, 270, 90);
            path.AddArc(rectangle.Right - diameter, rectangle.Bottom - diameter, diameter, diameter, 0, 90);
            path.AddArc(rectangle.X, rectangle.Bottom - diameter, diameter, diameter, 90, 90);
            path.CloseFigure();
            graphics.FillPath(brush, path);
        }
    }

    public static void SavePng(string sourcePath, string outputPath, int width, int height)
    {
        using (var source = Image.FromFile(sourcePath))
        using (var bitmap = Resize(source, width, height))
            bitmap.Save(outputPath, ImageFormat.Png);
    }

    public static void SaveOpenGraph(string sourcePath, string outputPath)
    {
        const int width = 1200, height = 630;
        using (var source = Image.FromFile(sourcePath))
        using (var bitmap = new Bitmap(width, height, PixelFormat.Format24bppRgb))
        using (var graphics = Graphics.FromImage(bitmap))
        {
            Configure(graphics);
            double targetRatio = (double)width / height;
            double sourceRatio = (double)source.Width / source.Height;
            RectangleF crop;
            if (sourceRatio > targetRatio)
            {
                float cropWidth = (float)(source.Height * targetRatio);
                crop = new RectangleF((source.Width - cropWidth) / 2f, 0, cropWidth, source.Height);
            }
            else
            {
                float cropHeight = (float)(source.Width / targetRatio);
                crop = new RectangleF(0, (source.Height - cropHeight) / 2f, source.Width, cropHeight);
            }
            graphics.DrawImage(source, new Rectangle(0, 0, width, height), crop, GraphicsUnit.Pixel);
            var encoder = Array.Find(ImageCodecInfo.GetImageEncoders(), item => item.MimeType == "image/jpeg");
            using (var parameters = new EncoderParameters(1))
            {
                parameters.Param[0] = new EncoderParameter(Encoder.Quality, 92L);
                bitmap.Save(outputPath, encoder, parameters);
            }
        }
    }

    public static void SaveWordmark(string sourcePath, string outputPath, bool white)
    {
        using (var source = new Bitmap(sourcePath))
        {
            int left = source.Width, top = source.Height, right = -1, bottom = -1;
            for (int y = 0; y < source.Height; y++)
            for (int x = 0; x < source.Width; x++)
            {
                Color pixel = source.GetPixel(x, y);
                double luminance = 0.2126 * pixel.R + 0.7152 * pixel.G + 0.0722 * pixel.B;
                if (luminance < 248)
                {
                    if (x < left) left = x;
                    if (x > right) right = x;
                    if (y < top) top = y;
                    if (y > bottom) bottom = y;
                }
            }
            if (right < left || bottom < top) throw new InvalidOperationException("No logo content found in the wordmark source.");

            const int padding = 28;
            left = Math.Max(0, left - padding);
            top = Math.Max(0, top - padding);
            right = Math.Min(source.Width - 1, right + padding);
            bottom = Math.Min(source.Height - 1, bottom + padding);
            var output = new Bitmap(right - left + 1, bottom - top + 1, PixelFormat.Format32bppArgb);
            for (int y = top; y <= bottom; y++)
            for (int x = left; x <= right; x++)
            {
                Color pixel = source.GetPixel(x, y);
                int luminance = (int)Math.Round(0.2126 * pixel.R + 0.7152 * pixel.G + 0.0722 * pixel.B);
                int alpha = Math.Max(0, 255 - luminance);
                if (alpha < 4) alpha = 0;
                int ink = white ? 255 : 0;
                output.SetPixel(x - left, y - top, Color.FromArgb(alpha, ink, ink, ink));
            }
            output.Save(outputPath, ImageFormat.Png);
            output.Dispose();
        }
    }

    public static void SaveWordmarkOnWhite(string sourcePath, string outputPath)
    {
        string temporary = Path.GetTempFileName();
        try
        {
            SaveWordmark(sourcePath, temporary, false);
            using (var logo = Image.FromFile(temporary))
            using (var bitmap = new Bitmap(logo.Width, logo.Height, PixelFormat.Format24bppRgb))
            using (var graphics = Graphics.FromImage(bitmap))
            {
                graphics.Clear(Color.White);
                graphics.DrawImageUnscaled(logo, 0, 0);
                bitmap.Save(outputPath, ImageFormat.Png);
            }
        }
        finally { File.Delete(temporary); }
    }

    public static void SaveMaskableIcon(string outputPath)
    {
        using (var bitmap = new Bitmap(512, 512, PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(bitmap))
        using (var brush = new LinearGradientBrush(new Rectangle(0, 0, 512, 512), Color.FromArgb(255, 220, 0), Color.FromArgb(255, 120, 0), 45f))
        using (var markBrush = new SolidBrush(Color.FromArgb(9, 6, 0)))
        {
            Configure(graphics);
            graphics.FillRectangle(brush, 0, 0, 512, 512);
            graphics.FillEllipse(markBrush, 75, 239, 34, 34);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(126, 209, 34, 94), 17);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(176, 180, 38, 152), 19);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(236, 138, 40, 236), 20);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(298, 180, 38, 152), 19);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(352, 209, 34, 94), 17);
            graphics.FillEllipse(markBrush, 403, 239, 34, 34);
            bitmap.Save(outputPath, ImageFormat.Png);
        }
    }

    private static byte[] PngBytes(Image source, int size)
    {
        using (var bitmap = Resize(source, size, size))
        using (var stream = new MemoryStream())
        {
            bitmap.Save(stream, ImageFormat.Png);
            return stream.ToArray();
        }
    }

    public static void SaveFavicon(string sourcePath, string outputPath)
    {
        int[] sizes = { 16, 32, 48 };
        byte[][] frames = new byte[sizes.Length][];
        using (var source = Image.FromFile(sourcePath))
            for (int i = 0; i < sizes.Length; i++) frames[i] = PngBytes(source, sizes[i]);

        using (var stream = File.Create(outputPath))
        using (var writer = new BinaryWriter(stream))
        {
            writer.Write((short)0);
            writer.Write((short)1);
            writer.Write((short)sizes.Length);
            int offset = 6 + 16 * sizes.Length;
            for (int i = 0; i < sizes.Length; i++)
            {
                writer.Write((byte)sizes[i]);
                writer.Write((byte)sizes[i]);
                writer.Write((byte)0);
                writer.Write((byte)0);
                writer.Write((short)1);
                writer.Write((short)32);
                writer.Write(frames[i].Length);
                writer.Write(offset);
                offset += frames[i].Length;
            }
            foreach (byte[] frame in frames) writer.Write(frame);
        }
    }
}
'@
Add-Type -TypeDefinition $typeDefinition -ReferencedAssemblies System.Drawing

$iconSource = Join-Path $sourceDir 'logo.png'
$wordmarkSource = Join-Path $sourceDir 'black-colored-logo-with-name-on-white-bg.png'
$ogSource = Join-Path $sourceDir 'og-image.png'

[GeetAssetBuilder]::SavePng($iconSource, (Join-Path $iconDir 'icon-192.png'), 192, 192)
[GeetAssetBuilder]::SavePng($iconSource, (Join-Path $iconDir 'icon-512.png'), 512, 512)
[GeetAssetBuilder]::SavePng($iconSource, (Join-Path $iconDir 'apple-touch-icon.png'), 180, 180)
[GeetAssetBuilder]::SaveMaskableIcon((Join-Path $iconDir 'icon-maskable-512.png'))
[GeetAssetBuilder]::SaveFavicon($iconSource, (Join-Path $publicDir 'favicon.ico'))
[GeetAssetBuilder]::SaveWordmark($wordmarkSource, (Join-Path $brandDir 'geet-wordmark-black.png'), $false)
[GeetAssetBuilder]::SaveWordmark($wordmarkSource, (Join-Path $brandDir 'geet-wordmark-white.png'), $true)
[GeetAssetBuilder]::SaveWordmarkOnWhite($wordmarkSource, (Join-Path $brandDir 'geet-wordmark-black-on-white.png'))
[GeetAssetBuilder]::SaveOpenGraph($ogSource, (Join-Path $ogDir 'geet-default.jpg'))

Get-ChildItem $brandDir, $iconDir, $ogDir | Select-Object FullName, Length