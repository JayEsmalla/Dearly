import Link from "next/link";
import { giftStyles, giftTypes, occasions, recipientTypes, recommendTemplates } from "@/app/data/options";
import { TemplatePreview } from "@/app/ui/template-preview";
import { ArrowIcon } from "@/app/ui/brand";
import { WorkflowHeader } from "@/app/ui/navigation";

type CreatePageProps = {
  searchParams: Promise<{ occasion?: string; recipient?: string; gift?: string; style?: string }>;
};

type GuidedStep = 1 | 2 | 3;

function buildCreateHref(values: { occasion?: string; recipient?: string; gift?: string; style?: string }) {
  const params = new URLSearchParams();
  if (values.occasion) params.set("occasion", values.occasion);
  if (values.recipient) params.set("recipient", values.recipient);
  if (values.gift) params.set("gift", values.gift);
  if (values.style) params.set("style", values.style);
  return `/create?${params.toString()}`;
}

function Summary({ occasion, recipient, gift, style }: { occasion?: string; recipient?: string; gift?: string; style?: string }) {
  return (
    <div className="selection-summary">
      {occasion && <span><small>Occasion</small><strong>{occasion}</strong></span>}
      {recipient && <span><small>For</small><strong>{recipient}</strong></span>}
      {gift && <span><small>Format</small><strong>{gift}</strong></span>}
      {style && <span><small>Style</small><strong>{style}</strong></span>}
    </div>
  );
}

export default async function CreatePage({ searchParams }: CreatePageProps) {
  const query = await searchParams;
  const occasion = occasions.find((item) => item.name === query.occasion)?.name;
  const gift = giftTypes.find((item) => item.name === query.gift)?.name;
  const recipient = recipientTypes.find((item) => item.name === query.recipient)?.name;
  const style = giftStyles.find((item) => item.name === query.style)?.name;
  const step: GuidedStep = !occasion ? 1 : !gift ? 2 : 3;
  const templates = gift ? recommendTemplates({ occasion, recipient: recipient, giftType: gift, style: style }) : [];

  const copy = {
    1: { eyebrow: "Start with the moment", title: <>Choose the <em>occasion.</em></>, body: "Tell us what is happening. We will keep the next choices relevant.", mini: "Pick one to continue", heading: "What are you celebrating?", count: `${occasions.length} occasions` },
    2: { eyebrow: "Choose the shape", title: <>Choose a gift <em>format.</em></>, body: "Pick the format that best fits what you want them to experience.", mini: occasion ?? "Gift format", heading: "What would you like to make?", count: `${giftTypes.length} formats` },
    3: { eyebrow: "Recommended for you", title: <>Pick a <em>starting point.</em></>, body: "Your closest matches come first. Explore all six designs, then make the words and details your own.", mini: gift ?? "Templates", heading: "Choose a template—or start fresh.", count: `${templates.length} designs` },
  } satisfies Record<GuidedStep, { eyebrow: string; title: React.ReactNode; body: string; mini: string; heading: string; count: string }>;

  const current = copy[step];
  const backHref = step === 1 ? "/" : step === 2 ? "/create" : buildCreateHref({ occasion, recipient, style });

  return (
    <main className="workflow-shell">
      <WorkflowHeader step={step} totalSteps={3} backHref={step > 1 ? backHref : undefined} exitLabel="Exit setup" />

      <div className="selection-layout">
        <aside className="selection-aside">
          <span className="step-label">Setup {step} of 3 · {current.eyebrow}</span>
          <h1>{current.title}</h1>
          <p>{current.body}</p>
          <Summary occasion={occasion} recipient={recipient} gift={gift} style={style} />
        </aside>

        <section className="selection-content" aria-labelledby="selection-title">
          <div className="selection-topline">
            <div><span className="mini-label">{current.mini}</span><h2 id="selection-title">{current.heading}</h2></div>
            <span className="selection-count">{current.count}</span>
          </div>

          {step === 1 && (
            <div className="occasion-grid">
              {occasions.map((option) => (
                <Link className="occasion-card" href={buildCreateHref({ occasion: option.name, gift, recipient, style })} key={option.name}>
                  <span className="occasion-number">{option.symbol}</span>
                  <span><strong>{option.name}</strong><small>{option.description}</small></span>
                  <ArrowIcon />
                </Link>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="gift-choice-grid">
              {giftTypes.map((option) => (
                <Link className={`gift-choice gift-choice--${option.tone}`} href={buildCreateHref({ occasion, recipient, gift: option.name, style })} key={option.name}>
                  <span className="gift-choice-symbol" aria-hidden="true">{option.symbol}</span>
                  <span><strong>{option.name}</strong><small>{option.description}</small></span>
                  <ArrowIcon diagonal />
                </Link>
              ))}
            </div>
          )}

          {step === 3 && gift && (
            <div className="template-selection-stack">
              <details className="template-preferences">
                <summary>Refine suggestions <small>Optional</small></summary>
                <form action="/create">
                  <input type="hidden" name="occasion" value={occasion} />
                  <input type="hidden" name="gift" value={gift} />
                  <label>For<select name="recipient" defaultValue={recipient ?? ""}><option value="">Anyone</option>{recipientTypes.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
                  <label>Feeling<select name="style" defaultValue={style ?? ""}><option value="">Any style</option>{giftStyles.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
                  <button type="submit">Update suggestions</button>
                </form>
              </details>
              <div className="template-grid">
                {templates.map((template, index) => {
                  const params = new URLSearchParams({ occasion: occasion ?? "Just Because", gift, template: template.id });
                  if (recipient) params.set("recipient", recipient);
                  if (style) params.set("style", style);
                  return (
                    <article className="template-card" key={template.id}>
                      <TemplatePreview template={template} />
                      <div className="template-card-copy">
                        <span className="template-rank">{index === 0 && template.score > 0 ? "Best match" : template.styles[0]}</span>
                        <h3>{template.name}</h3>
                        <p>{template.description}</p>
                        <div className="template-tags"><span>{template.theme}</span><span>{template.layout}</span><span>{template.decoration}</span></div>
                      </div>
                      <Link href={`/create/personalize?${params.toString()}`}>Use this template <span aria-hidden="true">→</span></Link>
                    </article>
                  );
                })}
              </div>
              <div className="scratch-card">
                <div><span className="mini-label">Your own direction</span><h3>Start from scratch</h3><p>Keep the selected format but begin with Dearly’s neutral defaults.</p></div>
                <Link href={`/create/personalize?${new URLSearchParams({ occasion: occasion ?? "Just Because", gift, template: "scratch", ...(recipient ? { recipient: recipient } : {}), ...(style ? { style: style } : {}) }).toString()}`}>Start fresh <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
