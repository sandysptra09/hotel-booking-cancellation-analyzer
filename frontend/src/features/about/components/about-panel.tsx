"use client";

import React from "react";
import {
  Award,
  BookOpen,
  Copyright,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppLogo } from "@/components/shared/app-logo";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface TeamMember {
  name: string;
  nim: string;
  role: string;
  initials: string;
  photo?: string;
  photoPosition?: string;
}

interface LecturerInfo {
  name: string;
  title: string;
  course: string;
  initials: string;
  photo?: string;
  photoPosition?: string;
}

const LECTURER: LecturerInfo = {
  name: "Dr. Muh. Asriadi AM, S.Pd., M.Pd.",
  title: "Dosen Pengampu Mata Kuliah",
  course: "Probabilitas dan Statistika — Kelas RPL 5A",
  initials: "MA",
  photo: "/team/dosen.jpg",
  photoPosition: "object-top",
};

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Mahesa Syawal Abdurahman",
    nim: "2403372",
    role: "Research & Statistical Documentation",
    initials: "MS",
    photo: "/team/mahesa.jpg",
    photoPosition: "object-[50%_15%]",
  },
  {
    name: "Ihsan Fathin M",
    nim: "2401413",
    role: "Backend & Statistical Engine",
    initials: "IF",
    photo: "/team/ihsan.jpg",
    photoPosition: "object-[50%_37%]",
  },
  {
    name: "Sandy Saputra",
    nim: "2401446",
    role: "Frontend & UI/UX Engineer",
    initials: "SS",
    photo: "/team/sandy.jpg",
    photoPosition: "object-center",
  },
];

export function AboutPanel() {
  return (
    <div className="space-y-8 pb-6">
      {/* Hero Header */}
      <Card className="overflow-hidden border-border/80 bg-card">
        <CardContent className="p-5 sm:p-6 md:p-8">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left gap-4 sm:gap-6 max-w-4xl">
            <AppLogo
              size={84}
              className="h-20 w-20 sm:h-[88px] sm:w-[88px] shrink-0"
            />
            <div className="space-y-3">
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight leading-snug">
                  Hotel Booking Cancellation Analyzer
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Aplikasi Analisis Statistik Deskriptif &amp; Inferensial Pola Pembatalan Reservasi Hotel
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
                <Badge variant="default" className="text-[11px] sm:text-xs font-medium">
                  Probabilitas dan Statistika
                </Badge>
                <Badge variant="secondary" className="text-[11px] sm:text-xs font-medium">
                  Kelas RPL 5A
                </Badge>
                <Badge variant="outline" className="text-[11px] sm:text-xs font-medium">
                  Kelompok: Antek antek Mahesa
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dosen Pengampu */}
      <section aria-labelledby="lecturer-heading" className="space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary uppercase tracking-wider">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pembimbing Akademik</span>
          </div>
          <h2 id="lecturer-heading" className="text-xl font-bold tracking-tight mt-0.5">
            Dosen Pengampu
          </h2>
        </div>

        <Card className="overflow-hidden border-border/80">
          <div className="flex flex-col sm:flex-row">
            <div className="relative aspect-square sm:h-52 sm:w-52 shrink-0 bg-muted/50 border-b sm:border-b-0 sm:border-r overflow-hidden">
              {LECTURER.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={LECTURER.photo}
                  alt={`Foto ${LECTURER.name}`}
                  className={`h-full w-full object-cover ${LECTURER.photoPosition ?? "object-top"}`}
                />
              ) : (
                <div className="flex h-full min-h-[180px] w-full flex-col items-center justify-center gap-2.5 bg-muted/40 p-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-border bg-background text-xl font-bold tracking-tight text-foreground shadow-sm">
                    {LECTURER.initials}
                  </div>
                  <span className="text-xs text-muted-foreground text-center">
                    Foto dosen belum diunggah
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-center p-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default" className="text-xs font-medium">
                  {LECTURER.title}
                </Badge>
                <Badge variant="outline" className="text-xs font-medium">
                  Ujian Akhir Semester (UAS)
                </Badge>
              </div>

              <div className="space-y-1">
                <h3 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                  {LECTURER.name}
                </h3>
                <p className="text-sm font-medium text-muted-foreground">
                  {LECTURER.course}
                </p>
              </div>

              <Separator />

              <p className="text-xs text-muted-foreground leading-relaxed">
                Dosen pembimbing dan penilai proyek analisis probabilitas serta statistika inferensial
                untuk Program Studi Rekayasa Perangkat Lunak.
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Tim Pengembang */}
      <section aria-labelledby="team-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-primary uppercase tracking-wider">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tim Pembuat</span>
            </div>
            <h2 id="team-heading" className="text-xl font-bold tracking-tight mt-0.5">
              Kelompok Antek antek Mahesa
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Rekayasa Perangkat Lunak — Kelas RPL 5A
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEAM_MEMBERS.map((member) => (
            <Card
              key={member.nim}
              className="overflow-hidden border-border/80 transition-shadow hover:shadow-md flex flex-col"
            >
              <div className="relative aspect-square w-full bg-muted/50 overflow-hidden border-b">
                {member.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={member.photo}
                    alt={`Foto ${member.name}`}
                    className={`h-full w-full object-cover ${member.photoPosition ?? "object-top"}`}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-muted/40">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-border bg-background text-2xl font-bold tracking-tight text-foreground shadow-sm">
                      {member.initials}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Foto anggota belum diunggah
                    </span>
                  </div>
                )}
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-base leading-snug">
                  {member.name}
                </CardTitle>
                <CardDescription className="font-mono text-xs">
                  NIM {member.nim}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-0 mt-auto">
                <Badge variant="secondary" className="text-xs font-medium">
                  {member.role}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Watermark, Hak Cipta & Atribusi Akademik */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Copyright className="h-4 w-4 text-primary" aria-hidden="true" />
              Hak Cipta &amp; Watermark Proyek
            </CardTitle>
            <CardDescription>
              Identitas kepemilikan karya akademik kelompok.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p className="text-foreground font-medium">
              &copy; 2026 Kelompok Antek antek Mahesa — RPL 5A.
            </p>
            <p>
              Dikembangkan untuk memenuhi tugas Ujian Akhir Semester (UAS) mata kuliah{" "}
              <strong className="text-foreground">Probabilitas dan Statistika</strong>{" "}
              di bawah bimbingan{" "}
              <strong className="text-foreground">
                Dr. Muh. Asriadi AM, S.Pd., M.Pd.
              </strong>
            </p>
            <Separator />
            <div className="flex items-start gap-2 text-xs">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Seluruh perhitungan statistik dipusatkan pada Backend FastAPI (SciPy &amp;
                Statsmodels) tanpa klaim kausalitas dan tanpa variabel <em>outcome leakage</em>.
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              Atribusi Dataset &amp; Referensi Ilmiah
            </CardTitle>
            <CardDescription>
              Sumber data publik yang digunakan dalam aplikasi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">
                Antonio, N., de Almeida, A., &amp; Nunes, L. (2019).
              </strong>{" "}
              <em>Hotel booking demand datasets.</em> Data in Brief, 22, 41–49.
              DOI: <code className="text-xs">10.1016/j.dib.2018.11.126</code>
            </p>
            <Separator />
            <div className="flex items-start gap-2 text-xs">
              <Award className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Dataset mencakup 119.390 catatan reservasi historis (1 Juli 2015 – 31 Agustus
                2017) pada dua properti hotel (City Hotel dan Resort Hotel).
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
