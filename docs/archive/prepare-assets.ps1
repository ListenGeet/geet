    public static void SaveMaskableIcon(string outputPath)
    {
        using (var bitmap = new Bitmap(512, 512, PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(bitmap))
        using (var backgroundBrush = new SolidBrush(Color.FromArgb(255, 220, 0)))
        using (var markBrush = new SolidBrush(Color.Black))
        {
            Configure(graphics);
            graphics.FillRectangle(backgroundBrush, 0, 0, 512, 512);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(77, 205, 51, 102), 26);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(154, 154, 51, 205), 26);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(230, 102, 52, 307), 26);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(307, 154, 51, 205), 26);
            FillRoundedRectangle(graphics, markBrush, new Rectangle(384, 205, 51, 102), 26);
            bitmap.Save(outputPath, ImageFormat.Png);
        }
    }