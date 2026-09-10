import type { GiftTemplate } from "@/app/data/options";
import { getPresentationDefaults } from "@/app/create/personalize/builder-config";

const symbols: Record<string, string> = {
  "Digital Letter": "✉", "Greeting Card": "♡", "Virtual Flowers": "✿",
  "Memory Album": "▧", "Gift Box": "◇", "Wish Jar": "✧",
};

/** A stationery swatch, with the template's actual palette and composition. */
export function TemplatePreview({ template }: { template: GiftTemplate }) {
  const presentation = getPresentationDefaults({ ...template, style: template.styles[0] });
  return (
    <div className={`design-swatch design-swatch--${template.theme.toLowerCase()} design-swatch--${template.layout} swatch-type--${presentation.typography} swatch-background--${presentation.background} swatch-effect--${presentation.effect}`} aria-hidden="true">
      <div className={`design-paper design-paper--${template.decoration}`}>
        <small>{template.starter ? template.occasions[0] : "A little something, just for you"}</small>
        <i>{symbols[template.giftType]}</i>
        <strong>{template.name}</strong>
        {template.giftType === "Memory Album" ? <div className="swatch-frames"><b>01</b><b>02</b><b>03</b></div> : <div className="swatch-lines"><b /><b /><b /></div>}
        <em>{template.starter?.signature ?? "Made with love"}</em>
      </div>
    </div>
  );
}
