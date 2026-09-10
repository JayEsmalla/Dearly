"use client";

import { useEffect, useRef, useState } from "react";
import { giftTemplates } from "@/app/data/options";
import { WorkflowHeader } from "@/app/ui/navigation";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { RecipientExperience } from "@/app/ui/recipient-experience";
import { ShareTools } from "@/app/ui/share-tools";
import { GiftMediaManager } from "@/app/ui/gift-media-manager";
import { backgroundAudioLimitBytes, voiceMessageLimitBytes } from "@/lib/gifts/media-config";
import {
  backgroundOptions,
  decorationOptions,
  effectOptions,
  getPresentationDefaults,
  getThemeName,
  layoutOptions,
  typographyOptions,
  type GiftPhoto,
  type GiftPresentation,
  type TemplatePreset,
} from "./builder-config";
import { defaultGiftFormatDetails, GiftFormatExperience, GiftFormatFields, type GiftFormatDetails } from "./gift-format-experience";

const themes = [
  { name: "Rose", color: "#d96f68", paper: "#fffaf5" },
  { name: "Wine", color: "#6d263b", paper: "#f8efea" },
  { name: "Sage", color: "#7f8d74", paper: "#f7f6ed" },
  { name: "Gold", color: "#bd8040", paper: "#fff5e3" },
] as const;

const defaultMessage = "You make ordinary days feel worth remembering.";
const defaultFinalMessage = "No matter the occasion, I hope you remember how much you mean to me.";
const defaultSignature = "Always,";
const allowedPhotoTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedAudioTypes = new Set(["audio/mpeg", "audio/mp4", "audio/ogg", "audio/webm", "audio/wav"]);
const maxPhotoBytes = 650_000;
const maxPhotos = 3;

type GiftEditorProps = {
  occasion: string;
  gift: string;
  recipientType?: string;
  style?: string;
  templateId?: string;
  template?: TemplatePreset | null;
};

type PublishedGift = { publicId: string; shareUrl: string; managementUrl: string; managementToken: string };
type LocalGiftDraft = {
  version: 1;
  recipient: string;
  sender: string;
  message: string;
  finalMessage?: string;
  signature?: string;
  details: GiftFormatDetails;
  themeName: string;
  presentation?: GiftPresentation;
  photos?: GiftPhoto[];
  savedAt: string;
};

type EditorSnapshot = {
  recipient: string;
  sender: string;
  message: string;
  finalMessage: string;
  signature: string;
  details: GiftFormatDetails;
  themeName: string;
  presentation: GiftPresentation;
  photos: GiftPhoto[];
};

const detailKeys: (keyof GiftFormatDetails)[] = [
  "headline", "flower", "flowerStyle", "memoryOne", "memoryTwo", "memoryThree", "albumMode",
  "surpriseOne", "surpriseTwo", "surpriseThree", "wishOne", "wishTwo", "wishThree", "wishOrder",
];

const getDraftKey = (occasion: string, gift: string, templateId?: string) => {
  const base = `dearly:draft:v1:${encodeURIComponent(occasion)}:${encodeURIComponent(gift)}`;
  return templateId ? `${base}:${encodeURIComponent(templateId)}` : base;
};

function restoreGiftDetails(value: unknown): GiftFormatDetails {
  const restored = { ...defaultGiftFormatDetails };
  if (!value || typeof value !== "object") return restored;
  const source = value as Record<string, unknown>;
  for (const key of detailKeys) {
    const candidate = source[key];
    if (typeof candidate === "string") restored[key] = candidate;
  }
  return restored;
}

function restorePresentation(value: unknown, fallback: GiftPresentation): GiftPresentation {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<GiftPresentation>;
  return {
    typography: typographyOptions.some((option) => option.value === candidate.typography) ? candidate.typography! : fallback.typography,
    background: backgroundOptions.some((option) => option.value === candidate.background) ? candidate.background! : fallback.background,
    layout: layoutOptions.some((option) => option.value === candidate.layout) ? candidate.layout! : fallback.layout,
    decoration: decorationOptions.some((option) => option.value === candidate.decoration) ? candidate.decoration! : fallback.decoration,
    effect: effectOptions.some((option) => option.value === candidate.effect) ? candidate.effect! : fallback.effect,
  };
}

function restorePhotos(value: unknown): GiftPhoto[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, maxPhotos).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Partial<GiftPhoto>;
    if (typeof item.dataUrl !== "string" || !/^data:image\/(?:jpeg|png|webp);base64,/i.test(item.dataUrl)) return [];
    return [{
      id: typeof item.id === "string" ? item.id : `restored-${Math.random().toString(36).slice(2)}`,
      name: typeof item.name === "string" ? item.name.slice(0, 80) : "Photo",
      dataUrl: item.dataUrl,
      caption: typeof item.caption === "string" ? item.caption.slice(0, 72) : "",
    }];
  });
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image."));
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

async function photoToFile(photo: GiftPhoto) {
  const response = await fetch(photo.dataUrl);
  const blob = await response.blob();
  return new File([blob], photo.name || "gift-photo", { type: blob.type || "image/webp" });
}

function formatMegabytes(bytes: number) {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function ChoiceRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="builder-choice-group">
      <legend>{label}</legend>
      <div className="builder-choice-row">
        {options.map((option) => (
          <button type="button" key={option.value} className={value === option.value ? "selected" : ""} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </fieldset>
  );
}

export default function GiftEditor({ occasion, gift, recipientType, style, templateId, template }: GiftEditorProps) {
  const initialPresentation = getPresentationDefaults(template, style);
  const initialTheme = themes.find((option) => option.name === getThemeName(template, style)) ?? themes[0];

  const [recipient, setRecipient] = useState("Mia");
  const [sender, setSender] = useState("Leo");
  const [message, setMessage] = useState(template?.starter?.message ?? defaultMessage);
  const [finalMessage, setFinalMessage] = useState(template?.starter?.finalMessage ?? defaultFinalMessage);
  const [signature, setSignature] = useState(template?.starter?.signature ?? defaultSignature);
  const [details, setDetails] = useState({ ...defaultGiftFormatDetails, ...template?.starter?.details });
  const [theme, setTheme] = useState(initialTheme);
  const [presentation, setPresentation] = useState<GiftPresentation>(initialPresentation);
  const [photos, setPhotos] = useState<GiftPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [backgroundAudio, setBackgroundAudio] = useState<File | null>(null);
  const [voiceMessage, setVoiceMessage] = useState<File | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("content");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [hasPreviewed, setHasPreviewed] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedGift, setPublishedGift] = useState<PublishedGift | null>(null);
  const [giftPin, setGiftPin] = useState("");
  const [opensAt, setOpensAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [loadedDraftKey, setLoadedDraftKey] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState("Loading local draft…");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const historyRef = useRef<EditorSnapshot[]>([]);
  const previewTriggerRef = useRef<HTMLButtonElement>(null);
  const draftKey = getDraftKey(occasion, gift, templateId);

  useEffect(() => {
    const syncSection = () => {
      const section = window.location.hash.replace("#builder-", "");
      setActiveSection(["content", "design", "effects", "delivery", "preview"].includes(section) ? section : "content");
    };
    const timer = window.setTimeout(syncSection, 0);
    window.addEventListener("hashchange", syncSection);
    return () => { window.clearTimeout(timer); window.removeEventListener("hashchange", syncSection); };
  }, []);

  const templatePresentation = () => getPresentationDefaults(template, style);
  const templateTheme = () => themes.find((option) => option.name === getThemeName(template, style)) ?? themes[0];

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const fallbackPresentation = getPresentationDefaults(template, style);
      let restoredRecipient = "Mia";
      let restoredSender = "Leo";
      let restoredMessage = template?.starter?.message ?? defaultMessage;
      let restoredFinalMessage = template?.starter?.finalMessage ?? defaultFinalMessage;
      let restoredSignature = template?.starter?.signature ?? defaultSignature;
      let restoredDetails = { ...defaultGiftFormatDetails, ...template?.starter?.details };
      let restoredTheme = themes.find((option) => option.name === getThemeName(template, style)) ?? themes[0];
      let restoredPresentation = fallbackPresentation;
      let restoredPhotos: GiftPhoto[] = [];
      let restoredStatus = templateId ? "Template ready" : "Autosave ready";
      let restoredSavedAt: number | null = null;

      try {
        const stored = window.localStorage.getItem(draftKey);
        if (stored) {
          const draft = JSON.parse(stored) as Partial<LocalGiftDraft>;
          if (draft.version === 1) {
            if (typeof draft.recipient === "string") restoredRecipient = draft.recipient.slice(0, 40);
            if (typeof draft.sender === "string") restoredSender = draft.sender.slice(0, 40);
            if (typeof draft.message === "string") restoredMessage = draft.message.slice(0, 240);
            if (typeof draft.finalMessage === "string") restoredFinalMessage = draft.finalMessage.slice(0, 180);
            if (typeof draft.signature === "string") restoredSignature = draft.signature.slice(0, 48);
            restoredDetails = restoreGiftDetails(draft.details);
            restoredTheme = themes.find((option) => option.name === draft.themeName) ?? restoredTheme;
            restoredPresentation = restorePresentation(draft.presentation, fallbackPresentation);
            restoredPhotos = restorePhotos(draft.photos);
            const savedTime = typeof draft.savedAt === "string" ? Date.parse(draft.savedAt) : Number.NaN;
            if (!Number.isNaN(savedTime)) restoredSavedAt = savedTime;
            restoredStatus = "Draft restored";
          }
        }
      } catch {
        restoredStatus = "Local storage unavailable";
      }

      setRecipient(restoredRecipient);
      setSender(restoredSender);
      setMessage(restoredMessage);
      setFinalMessage(restoredFinalMessage);
      setSignature(restoredSignature);
      setDetails(restoredDetails);
      setTheme(restoredTheme);
      setPresentation(restoredPresentation);
      setPhotos(restoredPhotos);
      setPhotoError(null);
      setLastSavedAt(restoredSavedAt);
      setDraftStatus(restoredStatus);
      setLoadedDraftKey(draftKey);
      historyRef.current = [];
      setCanUndo(false);
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [draftKey, style, template, templateId]);

  useEffect(() => {
    if (loadedDraftKey !== draftKey) return;
    const timeout = window.setTimeout(() => {
      try {
        const savedAt = new Date();
        const draft: LocalGiftDraft = {
          version: 1,
          recipient,
          sender,
          message,
          finalMessage,
          signature,
          details,
          themeName: theme.name,
          presentation,
          photos,
          savedAt: savedAt.toISOString(),
        };
        window.localStorage.setItem(draftKey, JSON.stringify(draft));
        setLastSavedAt(savedAt.getTime());
        setDraftStatus("Saved locally");
      } catch {
        setDraftStatus("Local storage unavailable");
      }
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [details, draftKey, finalMessage, loadedDraftKey, message, photos, presentation, recipient, sender, signature, theme]);

  useEffect(() => {
    if (!previewOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPreviewOpen(false);
        window.setTimeout(() => previewTriggerRef.current?.focus(), 0);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [previewOpen]);

  const snapshot = (): EditorSnapshot => ({
    recipient,
    sender,
    message,
    finalMessage,
    signature,
    details: { ...details },
    themeName: theme.name,
    presentation: { ...presentation },
    photos: photos.map((photo) => ({ ...photo })),
  });

  const invalidatePublication = () => {
    setHasPreviewed(false);
    setPublishedGift(null);
    setPublishError(null);
    if (loadedDraftKey === draftKey) setDraftStatus("Unsaved changes");
  };

  const beginEdit = () => {
    historyRef.current = [...historyRef.current.slice(-24), snapshot()];
    setCanUndo(true);
    invalidatePublication();
  };

  const undoLastChange = () => {
    const previous = historyRef.current.pop();
    if (!previous) return;
    setRecipient(previous.recipient);
    setSender(previous.sender);
    setMessage(previous.message);
    setFinalMessage(previous.finalMessage);
    setSignature(previous.signature);
    setDetails(previous.details);
    setTheme(themes.find((option) => option.name === previous.themeName) ?? themes[0]);
    setPresentation(previous.presentation);
    setPhotos(previous.photos);
    setCanUndo(historyRef.current.length > 0);
    invalidatePublication();
    setDraftStatus("Previous edit restored");
  };

  const resetTemplate = () => {
    beginEdit();
    setMessage(template?.starter?.message ?? defaultMessage);
    setFinalMessage(template?.starter?.finalMessage ?? defaultFinalMessage);
    setSignature(template?.starter?.signature ?? defaultSignature);
    setDetails({ ...defaultGiftFormatDetails, ...template?.starter?.details });
    setTheme(templateTheme());
    setPresentation(templatePresentation());
    setPhotos([]);
    setPhotoError(null);
    setBackgroundAudio(null);
    setVoiceMessage(null);
    setMediaError(null);
    setDraftStatus(template ? `${template.name} reset` : "Builder reset");
  };

  const startFreshDraft = () => {
    beginEdit();
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      setDraftStatus("Local storage unavailable");
    }
    setRecipient("");
    setSender("");
    setMessage("");
    setFinalMessage("");
    setSignature(defaultSignature);
    setDetails({ ...defaultGiftFormatDetails });
    setTheme(templateTheme());
    setPresentation(templatePresentation());
    setPhotos([]);
    setPhotoError(null);
    setBackgroundAudio(null);
    setVoiceMessage(null);
    setMediaError(null);
    setLastSavedAt(null);
    setDraftStatus("Fresh draft started");
  };

  const handlePhotoFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const selectedFiles = Array.from(input.files ?? []);
    input.value = "";
    if (selectedFiles.length === 0) return;

    const available = maxPhotos - photos.length;
    if (available <= 0) {
      setPhotoError(`You can attach up to ${maxPhotos} photos.`);
      return;
    }

    const candidates = selectedFiles.slice(0, available);
    const invalid = candidates.find((file) => !allowedPhotoTypes.has(file.type) || file.size > maxPhotoBytes);
    if (invalid) {
      setPhotoError("Use JPG, PNG, or WebP images under 650 KB each.");
      return;
    }

    try {
      const prepared = await Promise.all(candidates.map(async (file) => ({
        id: crypto.randomUUID(),
        name: file.name.slice(0, 80),
        dataUrl: await fileToDataUrl(file),
        caption: "",
      })));
      beginEdit();
      setPhotos((current) => [...current, ...prepared].slice(0, maxPhotos));
      setPhotoError(null);
    } catch {
      setPhotoError("One of those photos could not be read.");
    }
  };

  const chooseAudioFile = (kind: "background" | "voice", file: File | null) => {
    if (!file) return;
    const limit = kind === "background" ? backgroundAudioLimitBytes : voiceMessageLimitBytes;
    if (!allowedAudioTypes.has(file.type) || file.size > limit) {
      setMediaError(`Use MP3, M4A, OGG, WebM, or WAV audio under ${formatMegabytes(limit)}.`);
      return;
    }
    invalidatePublication();
    if (kind === "background") setBackgroundAudio(file);
    else setVoiceMessage(file);
    setMediaError(null);
  };

  const updatePhotoCaption = (id: string, caption: string) => {
    beginEdit();
    setPhotos((current) => current.map((photo) => photo.id === id ? { ...photo, caption } : photo));
  };

  const removePhoto = (id: string) => {
    beginEdit();
    setPhotos((current) => current.filter((photo) => photo.id !== id));
    setPhotoError(null);
  };

  const updatePresentation = <K extends keyof GiftPresentation>(key: K, value: GiftPresentation[K]) => {
    beginEdit();
    setPresentation((current) => ({ ...current, [key]: value }));
  };

  const openPreview = () => {
    setPreviewOpen(true);
    setHasPreviewed(true);
  };

  const uploadBuilderMedia = async (publicId: string, managementToken: string) => {
    const upload = async (mediaType: "image" | "background_audio" | "voice", file: File, caption?: string) => {
      const form = new FormData();
      form.append("mediaType", mediaType);
      form.append("file", file);
      if (caption) form.append("caption", caption);
      const response = await fetch(`/api/gifts/${encodeURIComponent(publicId)}/media`, {
        method: "POST",
        headers: { "X-Management-Token": managementToken },
        body: form,
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "One media file could not be uploaded.");
    };

    for (const photo of photos) await upload("image", await photoToFile(photo), photo.caption);
    if (backgroundAudio) await upload("background_audio", backgroundAudio, "Gift soundtrack");
    if (voiceMessage) await upload("voice", voiceMessage, `Voice message from ${sender || "sender"}`);
  };

  const publishCurrentGift = async () => {
    const now = Date.now();
    if (opensAt && new Date(opensAt).getTime() <= now) {
      setPublishError("Choose a scheduled opening time in the future, or leave it blank to open immediately.");
      return;
    }
    if (expiresAt && new Date(expiresAt).getTime() <= now) {
      setPublishError("Choose an expiration time in the future, or leave it blank for no expiration.");
      return;
    }
    if (opensAt && expiresAt && new Date(opensAt).getTime() >= new Date(expiresAt).getTime()) {
      setPublishError("Expiration must be after the scheduled opening.");
      return;
    }

    setPublishing(true);
    setPublishError(null);

    try {
      const session = await getSupabaseBrowser()?.auth.getSession();
      const accessToken = session?.data.session?.access_token;
      const response = await fetch("/api/gifts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify({
          occasion,
          giftType: gift,
          recipientName: recipient,
          senderName: sender,
          message,
          theme: theme.name.toLowerCase(),
          builderData: { finalMessage, signature, details, presentation },
          pin: giftPin || undefined,
          opensAt: opensAt ? new Date(opensAt).toISOString() : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const result = await response.json() as {
        gift?: { publicId: string };
        sharePath?: string;
        managementPath?: string;
        managementToken?: string;
        error?: { code?: string; message?: string };
      };

      if (!response.ok || !result.gift || !result.sharePath || !result.managementPath) {
        if (result.error?.code === "gift_service_not_configured") {
          throw new Error("Publishing is ready, but the gift service still needs to be connected.");
        }
        throw new Error(result.error?.message ?? "The gift could not be published. Please try again.");
      }

      if (result.managementToken) {
        window.localStorage.setItem(`dearly:management:${result.gift.publicId}`, result.managementToken);
      }

      const shareUrl = new URL(result.sharePath, window.location.origin).toString();
      const managementUrl = new URL(result.managementPath, window.location.origin).toString();
      const managementToken = result.managementToken ?? window.localStorage.getItem(`dearly:management:${result.gift.publicId}`) ?? "";

      if (managementToken && (photos.length || backgroundAudio || voiceMessage)) {
        try {
          await uploadBuilderMedia(result.gift.publicId, managementToken);
          setMediaError(null);
        } catch (error) {
          setMediaError(`${error instanceof Error ? error.message : "Some media could not be uploaded."} The gift is published; retry below.`);
        }
      }

      setPublishedGift({ publicId: result.gift.publicId, shareUrl, managementUrl, managementToken });

      try {
        const stored = window.localStorage.getItem("dearly:guest-gifts:v1");
        const history = stored ? JSON.parse(stored) as { publicId: string; shareUrl: string; managementUrl: string; recipientName: string; savedAt: string }[] : [];
        const next = [{ publicId: result.gift.publicId, shareUrl, managementUrl, recipientName: recipient, savedAt: new Date().toISOString() }, ...history.filter((item) => item.publicId !== result.gift!.publicId)].slice(0, 50);
        window.localStorage.setItem("dearly:guest-gifts:v1", JSON.stringify(next));
      } catch {
        // Publishing succeeded; local management history is only a convenience.
      }
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "The gift could not be published. Please try again.");
    } finally {
      setPublishing(false);
    }
  };

  const backParams = new URLSearchParams({ occasion });
  if (recipientType) backParams.set("recipient", recipientType);
  if (gift) backParams.set("gift", gift);
  if (style) backParams.set("style", style);
  const previewStyle = { "--theme-color": theme.color, "--theme-paper": theme.paper } as React.CSSProperties;
  const experienceProps = { gift, recipient, sender, message, details, signature, photos, presentation, finalMessage };

  return (
    <main className="editor-shell" data-section={activeSection}>
      <div inert={previewOpen}>
      <WorkflowHeader
        backHref={`/create?${backParams.toString()}`}
        backLabel="Templates"
        context={`${gift}${template?.name ? ` · Based on ${template.name}` : ""}`}
        exitLabel="Exit builder"
      />

      <nav className="editor-section-nav" aria-label="Gift builder sections">
        {["content", "design", "effects", "delivery", "preview"].map((section) => (
          <a key={section} href={`#builder-${section}`} aria-current={activeSection === section ? "location" : undefined} onClick={() => setActiveSection(section)}>{section === "content" ? "Write" : section === "delivery" ? "Send" : section[0].toUpperCase() + section.slice(1)}</a>
        ))}
      </nav>

      <div className="editor-workspace">
        <section className="editor-controls" aria-labelledby="editor-title">
          <div className="editor-heading">
            <span className="step-label">Gift builder{template?.name ? ` · ${template.name}` : templateId === "scratch" ? " · From scratch" : ""}</span>
            <h1 id="editor-title">Make it <em>personal.</em></h1>
            <p>Shape the words, design, photos, and motion. Your preview updates as you edit.</p>
          </div>

          <div className="draft-status-row" role="status" aria-live="polite">
            <span><i aria-hidden="true" />{draftStatus}{lastSavedAt ? <small> · {new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small> : null}</span>
            <button type="button" onClick={startFreshDraft}>Start fresh</button>
          </div>

          <div className="builder-toolbar" aria-label="Editor history controls">
            <button type="button" onClick={undoLastChange} disabled={!canUndo}>↶ Undo</button>
            <button type="button" onClick={resetTemplate}>Reset template</button>
          </div>

          <section className="builder-section" id="builder-content" aria-labelledby="builder-content-title">
            <div className="builder-section-heading"><span>01</span><h2 id="builder-content-title">Content</h2></div>
            {recipientType && <p className="builder-context-note">Suggested for: <strong>{recipientType}</strong>{style ? <> · <strong>{style}</strong></> : null}</p>}

            <div className="field-grid">
              <label><span>To</span><input value={recipient} maxLength={40} onChange={(event) => { beginEdit(); setRecipient(event.target.value); }} placeholder="Recipient name" /></label>
              <label><span>From</span><input value={sender} maxLength={40} onChange={(event) => { beginEdit(); setSender(event.target.value); }} placeholder="Your name" /></label>
            </div>

            <label className="message-field">
              <span>{gift === "Digital Letter" ? "Your letter" : gift === "Greeting Card" ? "Inside message" : gift === "Virtual Flowers" ? "Bouquet note" : gift === "Memory Album" ? "Album dedication" : gift === "Gift Box" ? "Final note" : "Jar dedication"} <small>{message.length}/240</small></span>
              <textarea value={message} maxLength={240} rows={4} onChange={(event) => { beginEdit(); setMessage(event.target.value); }} placeholder="Write what you want them to remember…" />
            </label>

            <GiftFormatFields gift={gift} details={details} onChange={(next) => { beginEdit(); setDetails(next); }} />

            <label className="message-field">
              <span>Signature <small>{signature.length}/48</small></span>
              <input value={signature} maxLength={48} onChange={(event) => { beginEdit(); setSignature(event.target.value); }} placeholder="Always," />
            </label>

            <label className="message-field final-message-field">
              <span>Final reveal note <small>{finalMessage.length}/180</small></span>
              <textarea value={finalMessage} maxLength={180} rows={3} onChange={(event) => { beginEdit(); setFinalMessage(event.target.value); }} placeholder="Leave them with one last thought…" />
            </label>

            <div className="photo-builder">
              <div className="photo-builder-heading"><span>Photos <small>{photos.length}/{maxPhotos}</small></span><label className={photos.length >= maxPhotos ? "disabled" : ""}>Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={photos.length >= maxPhotos} onChange={handlePhotoFiles} /></label></div>
              <p>JPG, PNG, or WebP · up to 650 KB each in the autosaved draft. When published, Dearly compresses them and stores them privately.</p>
              {photoError && <p className="photo-error" role="alert">{photoError}</p>}
              {photos.length > 0 && (
                <div className="photo-editor-list">
                  {photos.map((photo, index) => (
                    <div className="photo-editor-item" key={photo.id}>
                      <div className="photo-editor-thumb" role="img" aria-label={photo.caption || photo.name} style={{ backgroundImage: `url(${photo.dataUrl})` }}><span>{index + 1}</span></div>
                      <label><span>Caption {index + 1}</span><input value={photo.caption} maxLength={72} onChange={(event) => updatePhotoCaption(photo.id, event.target.value)} placeholder="What should they remember?" /></label>
                      <button type="button" onClick={() => removePhoto(photo.id)} aria-label={`Remove ${photo.name}`}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="audio-builder">
              <div className="audio-builder-heading"><span>Optional audio</span><small>Never autoplayed · reselect audio after a browser refresh until published.</small></div>
              <div className="audio-builder-grid">
                <label><strong>Background soundtrack</strong><small>MP3, M4A, OGG, WebM, WAV · {formatMegabytes(backgroundAudioLimitBytes)} max</small><input type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/webm,audio/wav" onChange={(event) => { chooseAudioFile("background", event.currentTarget.files?.[0] ?? null); event.currentTarget.value = ""; }} /></label>
                <label><strong>Voice message</strong><small>Personal audio note · {formatMegabytes(voiceMessageLimitBytes)} max</small><input type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/webm,audio/wav" onChange={(event) => { chooseAudioFile("voice", event.currentTarget.files?.[0] ?? null); event.currentTarget.value = ""; }} /></label>
              </div>
              {(backgroundAudio || voiceMessage) && <div className="audio-builder-selected">{backgroundAudio && <span>♪ Soundtrack: <strong>{backgroundAudio.name}</strong><button type="button" onClick={() => { invalidatePublication(); setBackgroundAudio(null); }}>Remove</button></span>}{voiceMessage && <span>◉ Voice: <strong>{voiceMessage.name}</strong><button type="button" onClick={() => { invalidatePublication(); setVoiceMessage(null); }}>Remove</button></span>}</div>}
              {mediaError && !publishedGift && <p className="photo-error" role="alert">{mediaError}</p>}
            </div>
          </section>

          <section className="builder-section" id="builder-design" aria-labelledby="builder-design-title">
            <div className="builder-section-heading"><span>02</span><h2 id="builder-design-title">Design</h2></div>
            <fieldset className="builder-choice-group">
              <legend>Try a complete look · keeps your words and photos</legend>
              <div className="builder-choice-row">
                {giftTemplates.filter((item) => item.giftType === gift).map((item) => (
                  <button type="button" key={item.id} onClick={() => {
                    beginEdit();
                    setTheme(themes.find((option) => option.name === item.theme) ?? themes[0]);
                    setPresentation(getPresentationDefaults({ ...item, style: item.styles[0] }));
                  }}>{item.name}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className="theme-picker">
              <legend>Color mood</legend>
              <div className="theme-options">
                {themes.map((option) => (
                  <button aria-label={option.name} aria-pressed={theme.name === option.name} className={theme.name === option.name ? "selected" : ""} key={option.name} onClick={() => { beginEdit(); setTheme(option); }} type="button">
                    <i style={{ backgroundColor: option.color }} aria-hidden="true">{theme.name === option.name ? "✓" : ""}</i><span>{option.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <ChoiceRow label="Background" value={presentation.background} options={backgroundOptions} onChange={(value) => updatePresentation("background", value)} />
            <ChoiceRow label="Typography" value={presentation.typography} options={typographyOptions} onChange={(value) => updatePresentation("typography", value)} />
            <ChoiceRow label="Layout" value={presentation.layout} options={layoutOptions} onChange={(value) => updatePresentation("layout", value)} />
            <ChoiceRow label="Decorations" value={presentation.decoration} options={decorationOptions} onChange={(value) => updatePresentation("decoration", value)} />
          </section>

          <section className="builder-section" id="builder-effects" aria-labelledby="builder-effects-title">
            <div className="builder-section-heading"><span>03</span><h2 id="builder-effects-title">Effects</h2></div>
            <p className="builder-section-copy">Choose one lightweight reveal effect. Reduced-motion preferences are respected automatically.</p>
            <div className="effect-picker">
              {effectOptions.map((option) => (
                <button type="button" key={option.value} className={presentation.effect === option.value ? "selected" : ""} aria-pressed={presentation.effect === option.value} onClick={() => updatePresentation("effect", option.value)}><i aria-hidden="true">{option.symbol}</i><span>{option.label}</span></button>
              ))}
            </div>
          </section>

          <section className="builder-section" id="builder-delivery" aria-labelledby="builder-delivery-title">
            <div className="builder-section-heading"><span>04</span><h2 id="builder-delivery-title">Delivery & privacy</h2></div>
            <p className="builder-section-copy">Every gift uses a randomized link. Add a PIN or expiration only when the moment needs extra privacy.</p>
            <div className="delivery-privacy-card">
              <div className="delivery-link-only"><span aria-hidden="true">↗</span><div><strong>Link-only access</strong><small>Not indexed or publicly listed by Dearly.</small></div></div>
              <label><span>Optional recipient PIN <small>4–8 digits</small></span><input type="password" inputMode="numeric" autoComplete="new-password" maxLength={8} value={giftPin} onChange={(event) => { invalidatePublication(); setGiftPin(event.target.value.replace(/\D/g, "").slice(0, 8)); }} placeholder="Leave blank for no PIN" /><small className="delivery-field-note">For privacy, the PIN is not saved in the local draft. Share it separately from the gift link.</small></label>
              <label><span>Scheduled opening</span><input type="datetime-local" value={opensAt} onChange={(event) => { invalidatePublication(); setOpensAt(event.target.value); }} /><small className="delivery-field-note">Leave blank to open immediately. Times are converted to an absolute instant when published.</small></label>
              <label><span>Optional expiration</span><input type="datetime-local" value={expiresAt} onChange={(event) => { invalidatePublication(); setExpiresAt(event.target.value); }} /><small className="delivery-field-note">After this time, the recipient link stops opening the gift.</small></label>
            </div>
          </section>

          {!publishedGift ? (
            <div className="builder-publish-actions">
              <button ref={previewTriggerRef} className="preview-button" type="button" onClick={openPreview} disabled={!recipient.trim() || !sender.trim() || !message.trim() || !finalMessage.trim()}>
                Wrap & preview <span aria-hidden="true">→</span>
              </button>
              <button className="publish-button" data-ready={hasPreviewed} type="button" onClick={publishCurrentGift} disabled={!hasPreviewed || publishing || !recipient.trim() || !sender.trim() || !message.trim() || Boolean(giftPin && giftPin.length < 4) || Boolean(opensAt && expiresAt && new Date(opensAt).getTime() >= new Date(expiresAt).getTime())}>{publishing ? "Publishing…" : hasPreviewed ? "Publish gift" : "Preview before publishing"}</button>
              {publishError && <p className="publish-error" role="alert">{publishError}</p>}
              <p className="local-note"><span aria-hidden="true">i</span> Guest publishing uses a public recipient link and a separate private management link.</p>
            </div>
          ) : (
            <section className="share-panel" aria-live="polite">
              <span className="share-success">Gift published</span><h2>Your link is ready.</h2><p>Send this private link directly to {recipient}.</p>
              <input aria-label="Share link" readOnly value={publishedGift.shareUrl} onFocus={(event) => event.currentTarget.select()} />
              <ShareTools url={publishedGift.shareUrl} recipientName={recipient} senderName={sender} />
              <div className="share-actions"><a href={publishedGift.shareUrl} target="_blank" rel="noreferrer">Open recipient gift ↗</a><a href={publishedGift.managementUrl}>Manage privately →</a></div>
              <a className="management-link" href={publishedGift.managementUrl}>Private management link</a>
              {giftPin && <small className="management-warning">PIN protection is on. Share the PIN separately from the recipient link.</small>}
              {mediaError && <p className="publish-error" role="alert">{mediaError}</p>}
              <GiftMediaManager publicId={publishedGift.publicId} managementToken={publishedGift.managementToken} compact />
              <small className="management-warning">Keep the management link private. Anyone with it can edit or disable this gift.</small>
            </section>
          )}
        </section>

        <section className="editor-preview" id="builder-preview" aria-label="Live gift preview" style={previewStyle}>
          <div className="preview-label"><span><i /> Live preview</span><span>{"Recipient view"}</span></div>
          <div className="preview-canvas">
            <span className="preview-occasion">{occasion}</span>
            <GiftFormatExperience {...experienceProps} compact />
            <span className="preview-watermark">Made with Dearly</span>
          </div>
        </section>
      </div>

      </div>

      {previewOpen && (
        <div className="gift-modal" role="dialog" aria-modal="true" aria-label="Recipient gift preview" style={previewStyle}>
          <button className="modal-close" type="button" onClick={() => { setPreviewOpen(false); window.setTimeout(() => previewTriggerRef.current?.focus(), 0); }} aria-label="Close recipient preview" autoFocus>×</button>
          <RecipientExperience recipientName={recipient} senderName={sender} occasion={occasion} giftType={gift} finalMessage={finalMessage} preview>
            <GiftFormatExperience {...experienceProps} />
          </RecipientExperience>
        </div>
      )}
    </main>
  );
}
