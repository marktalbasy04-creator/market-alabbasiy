
import { randomUUID } from "crypto";
import { requireAdmin } from "../../lib/auth.js";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "5mb"
    }
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  if (!requireAdmin(req)) {
    return res.status(401).json({
      error: "سجل الدخول مرة أخرى"
    });
  }

  try {
    const { image } = req.body || {};

    if (!image || typeof image !== "string") {
      return res.status(400).json({
        error: "الصورة غير صالحة"
      });
    }

    const match = image.match(
      /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/
    );

    if (!match) {
      return res.status(400).json({
        error: "الصيغ المسموحة JPG وPNG وWEBP"
      });
    }

    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const buffer = Buffer.from(match[2], "base64");

    if (!buffer.length || buffer.length > 4 * 1024 * 1024) {
      return res.status(413).json({
        error: "حجم الصورة يجب ألا يتجاوز 4 ميجابايت"
      });
    }

    const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!base || !key) {
      throw new Error("إعدادات Supabase غير مكتملة");
    }

    const filename = `${Date.now()}-${randomUUID()}.${ext}`;
    const path = `products/${filename}`;

    const response = await fetch(
      `${base}/storage/v1/object/market-images/${path}`,
      {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": `image/${ext}`,
          "x-upsert": "false"
        },
        body: buffer
      }
    );

    if (!response.ok) {
      console.error(await response.text());
      throw new Error("تعذر رفع الصورة إلى التخزين");
    }

    const url =
      `${base}/storage/v1/object/public/market-images/${path}`;

    return res.status(200).json({
      ok: true,
      url
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: error.message || "حدث خطأ أثناء رفع الصورة"
    });
  }
}
