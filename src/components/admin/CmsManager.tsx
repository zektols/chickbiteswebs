'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/providers/ToastProvider';

export function CmsManager({
  sections,
  announcement,
  about,
}: {
  sections: Array<{
    section_key: string;
    title: string;
    subtitle: string;
    content: Record<string, unknown>;
    is_visible: boolean;
  }>;
  announcement: { enabled: boolean; message: string; cta_text: string; cta_url: string };
  about: { headline: string; story: string; mission: string[] };
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [annEnabled, setAnnEnabled] = useState(announcement.enabled);
  const [annMessage, setAnnMessage] = useState(announcement.message);
  const [annCtaText, setAnnCtaText] = useState(announcement.cta_text);
  const [annCtaUrl, setAnnCtaUrl] = useState(announcement.cta_url);

  const [aboutHeadline, setAboutHeadline] = useState(about.headline);
  const [aboutStory, setAboutStory] = useState(about.story);

  const [sectionEdits, setSectionEdits] = useState(sections);

  const saveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'website_setting',
        settingKey: 'announcement_bar',
        value: {
          enabled: annEnabled,
          message: annMessage,
          cta_text: annCtaText,
          cta_url: annCtaUrl,
        },
      }),
    });
    showToast('Announcement Bar Disimpan');
    router.refresh();
  };

  const saveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'website_setting',
        settingKey: 'about_content',
        value: {
          headline: aboutHeadline,
          story: aboutStory,
          mission: about.mission,
        },
      }),
    });
    showToast('Halaman About Diperbarui');
    router.refresh();
  };

  const saveSection = async (sec: (typeof sectionEdits)[0]) => {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'homepage_section',
        sectionKey: sec.section_key,
        title: sec.title,
        subtitle: sec.subtitle,
        content: sec.content,
        is_visible: sec.is_visible,
      }),
    });
    showToast(`Section "${sec.section_key}" Disimpan`);
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
        Content Management & Homepage Editor
      </h1>

      {/* Announcement Bar */}
      <form
        onSubmit={saveAnnouncement}
        className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">Announcement Bar</h2>
          <label className="flex items-center gap-2 text-xs font-bold text-[#4A2615]">
            <input
              type="checkbox"
              checked={annEnabled}
              onChange={(e) => setAnnEnabled(e.target.checked)}
            />
            Aktifkan Bar
          </label>
        </div>
        <input
          value={annMessage}
          onChange={(e) => setAnnMessage(e.target.value)}
          className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={annCtaText}
            onChange={(e) => setAnnCtaText(e.target.value)}
            placeholder="CTA Text"
            className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
          />
          <input
            value={annCtaUrl}
            onChange={(e) => setAnnCtaUrl(e.target.value)}
            placeholder="CTA URL (/menu)"
            className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-[#4A2615] px-5 py-2 text-xs font-bold text-[#FFF8EB]"
        >
          Simpan Announcement Bar
        </button>
      </form>

      {/* Homepage Sections */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#4A2615]">Homepage Sections</h2>
        {sectionEdits.map((sec, idx) => (
          <div
            key={sec.section_key}
            className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-code text-xs font-bold uppercase text-[#E97826]">
                {sec.section_key}
              </span>
              <label className="flex items-center gap-2 text-xs font-bold text-[#4A2615]">
                <input
                  type="checkbox"
                  checked={sec.is_visible}
                  onChange={(e) => {
                    const copy = [...sectionEdits];
                    copy[idx] = { ...sec, is_visible: e.target.checked };
                    setSectionEdits(copy);
                  }}
                />
                Tampilkan Section
              </label>
            </div>
            <input
              value={sec.title}
              onChange={(e) => {
                const copy = [...sectionEdits];
                copy[idx] = { ...sec, title: e.target.value };
                setSectionEdits(copy);
              }}
              placeholder="Headline"
              className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm font-bold"
            />
            <input
              value={sec.subtitle}
              onChange={(e) => {
                const copy = [...sectionEdits];
                copy[idx] = { ...sec, subtitle: e.target.value };
                setSectionEdits(copy);
              }}
              placeholder="Subtitle"
              className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={String(sec.content?.description || '')}
              onChange={(e) => {
                const copy = [...sectionEdits];
                copy[idx] = {
                  ...sec,
                  content: { ...sec.content, description: e.target.value },
                };
                setSectionEdits(copy);
              }}
              placeholder="Deskripsi section"
              className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => saveSection(sec)}
              className="rounded-full bg-[#E97826] px-4 py-2 text-xs font-bold text-[#FFFFFF]"
            >
              Simpan Section
            </button>
          </div>
        ))}
      </div>

      {/* About Story */}
      <form
        onSubmit={saveAbout}
        className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4"
      >
        <h2 className="font-display text-xl font-bold text-[#4A2615]">About Page Editor</h2>
        <input
          value={aboutHeadline}
          onChange={(e) => setAboutHeadline(e.target.value)}
          className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm font-bold"
        />
        <textarea
          rows={4}
          value={aboutStory}
          onChange={(e) => setAboutStory(e.target.value)}
          className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-full bg-[#4A2615] px-5 py-2 text-xs font-bold text-[#FFF8EB]"
        >
          Simpan About Story
        </button>
      </form>
    </div>
  );
}
