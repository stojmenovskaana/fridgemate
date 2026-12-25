
import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

import {
  detectFridgeIngredients,
  GeminiError,
} from "@/lib/ai/gemini";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 4 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function isValidImage(
  buffer: Buffer,
  mimeType: string
) {
  if (mimeType === "image/jpeg") {
    return (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      buffer.subarray(0, 8).toString("hex") ===
      "89504e470d0a1a0a"
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString() === "RIFF" &&
      buffer.subarray(8, 12).toString() === "WEBP"
    );
  }

  return false;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in." },
        { status: 401 }
      );
    }

    const contentLength = Number(
      request.headers.get("content-length") ?? 0
    );

    if (contentLength > MAX_FILE_SIZE + 65536) {
      return NextResponse.json(
        { error: "Image must be smaller than 4 MB." },
        { status: 413 }
      );
    }

    const formData = await request.formData();

    const image = formData.get("image");

    if (!(image instanceof File)) {
      return NextResponse.json(
        { error: "Please upload an image." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(image.type)) {
      return NextResponse.json(
        {
          error:
            "Only JPG, PNG and WEBP images are supported.",
        },
        { status: 400 }
      );
    }

    if (
      image.size === 0 ||
      image.size > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        {
          error:
            "Image must be between 1 byte and 4 MB.",
        },
        { status: 400 }
      );
    }

    const imageBuffer = Buffer.from(
      await image.arrayBuffer()
    );

    if (!isValidImage(imageBuffer, image.type)) {
      return NextResponse.json(
        { error: "Invalid image file." },
        { status: 400 }
      );
    }

    const {
      data: catalog,
      error: catalogError,
    } = await supabase
      .from("ingredients")
      .select("name")
      .order("name");

    if (catalogError) {
      throw catalogError;
    }

    const catalogNames = (catalog ?? []).map(
      (ingredient) => ingredient.name
    );

    const ingredients =
      await detectFridgeIngredients(
        imageBuffer.toString("base64"),
        image.type,
        catalogNames
      );

    return NextResponse.json({
      ingredients,
    });
  } catch (error) {
    if (error instanceof GeminiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("Fridge scan failed:", error);

    return NextResponse.json(
      {
        error:
          "Unable to scan your fridge. Please try again.",
      },
      { status: 500 }
    );
  }
}
