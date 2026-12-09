import { API_V1_URL } from "@/lib/utils/config";
import type { CustomDatasetAnalysisResponse } from "./types";

export function getCustomTemplateUrl(format: "xlsx" | "csv"): string {
  return `${API_V1_URL}/custom-dataset/template?format=${format}`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Gagal membaca isi file."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error("Gagal membaca file dari perangkat."));
    reader.readAsDataURL(file);
  });
}

async function postAnalyzePayload(
  filename: string,
  contentBase64: string
): Promise<CustomDatasetAnalysisResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_V1_URL}/custom-dataset/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        filename,
        content_base64: contentBase64,
      }),
    });
  } catch {
    throw new Error(
      "Tidak dapat terhubung ke server backend. Pastikan layanan backend aktif lalu coba lagi."
    );
  }

  if (!response.ok) {
    let detail = `Analisis gagal (kode ${response.status}).`;
    try {
      const errBody = (await response.json()) as { detail?: unknown };
      if (typeof errBody?.detail === "string") {
        detail = errBody.detail;
      }
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(detail);
  }

  return (await response.json()) as CustomDatasetAnalysisResponse;
}

export async function uploadAndAnalyzeCustomDataset(
  file: File
): Promise<CustomDatasetAnalysisResponse> {
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error("Ukuran file melebihi batas maksimal 5 MB.");
  }
  const contentBase64 = await fileToBase64(file);
  return postAnalyzePayload(file.name, contentBase64);
}

export async function analyzeSampleTemplate(): Promise<CustomDatasetAnalysisResponse> {
  let tplResp: Response;
  try {
    tplResp = await fetch(getCustomTemplateUrl("csv"), { cache: "no-store" });
  } catch {
    throw new Error("Tidak dapat mengambil data template dari server backend.");
  }
  if (!tplResp.ok) {
    throw new Error("Gagal mengambil data template dari backend.");
  }
  const blob = await tplResp.blob();
  const sampleFile = new File([blob], "template_dataset_hotel.csv", {
    type: "text/csv",
  });
  return uploadAndAnalyzeCustomDataset(sampleFile);
}
