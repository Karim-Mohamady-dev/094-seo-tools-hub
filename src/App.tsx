import { useMemo, useState } from 'react'
import { CheckCircle, ClipboardText, Globe, Link as LinkIcon, ListChecks, MagnifyingGlass, TextAa, Copy, Check, GlobeHemisphereWest } from '@phosphor-icons/react'
import { useI18n } from './i18n'

const TABS = ['keywords', 'meta', 'titles', 'url', 'checklist'] as const
type Tab = (typeof TABS)[number]

const CHECK_ITEMS = [
  'checkTitleTag', 'checkDesc', 'checkHeading', 'checkImages', 'checkLinks', 'checkMobile', 'checkSpeed', 'checkSitemap',
]
const CHECK_LABELS: Record<string, { en: string; ar: string }> = {
  checkTitleTag: { en: 'Title tag is unique and under 60 characters', ar: 'وسم العنوان فريد وأقل من 60 حرفا' },
  checkDesc: { en: 'Meta description is written and under 160 characters', ar: 'الوصف التعريفي مكتوب وأقل من 160 حرفا' },
  checkHeading: { en: 'One H1 heading describes the page', ar: 'عنوان H1 واحد يصف الصفحة' },
  checkImages: { en: 'Every image has alt text', ar: 'كل صورة لها نص بديل' },
  checkLinks: { en: 'Internal links point to live pages', ar: 'الروابط الداخلية تشير إلى صفحات تعمل' },
  checkMobile: { en: 'Page reads well on a 390px screen', ar: 'الصفحة مقروءة على شاشة 390 بكسل' },
  checkSpeed: { en: 'Images are compressed and the page loads fast', ar: 'الصور مضغوطة والصفحة تتحميل بسرعة' },
  checkSitemap: { en: 'Page is included in the sitemap', ar: 'الصفحة مضمنة في خريطة الموقع' },
}

const STOP = new Set('the a an and or of to in on for with is are was were be been it its this that as at by from you your we our they their he she his her not no do does did can could will would should i me my we us our and or but if then than so such very just about into over under more most other some any all each when where who whom which what how why'.split(' '))

function slugify(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-')
}

export default function App() {
  const { lang, setLang, t } = useI18n('seo-tools-hub-lang')
  const [tab, setTab] = useState<Tab>('keywords')
  const [text, setText] = useState('')
  const [kwError, setKwError] = useState('')
  const [kwResult, setKwResult] = useState<null | { words: number; sentences: number; chars: number; avg: string; top: [string, number][] }>(null)
  const [metaTitle, setMetaTitle] = useState('SEO Tools Hub — check your pages before you publish')
  const [metaDesc, setMetaDesc] = useState('Free client side SEO tools: keyword counts, search previews, title ideas, URL tools and a launch checklist.')
  const [metaUrl, setMetaUrl] = useState('https://example.com/seo-tools')
  const [topic, setTopic] = useState('')
  const [style, setStyle] = useState('benefit')
  const [titleError, setTitleError] = useState('')
  const [titles, setTitles] = useState<string[]>([])
  const [urlInput, setUrlInput] = useState('https://example.com/my page?utm_source=newsletter')
  const [urlOut, setUrlOut] = useState('')
  const [copied, setCopied] = useState(false)
  const [utm, setUtm] = useState({ source: 'newsletter', medium: 'email', campaign: 'spring-launch' })
  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem('seo-tools-hub-checks') || '{}') } catch { return {} }
  })
  const toggleCheck = (k: string) => {
    const next = { ...checks, [k]: !checks[k] }
    setChecks(next)
    try { localStorage.setItem('seo-tools-hub-checks', JSON.stringify(next)) } catch { /* ignore */ }
  }
  const doneCount = CHECK_ITEMS.filter((k) => checks[k]).length

  const analyse = () => {
    if (text.trim().length < 10) { setKwError(t('kwError')); return }
    setKwError('')
    const words = text.trim().split(/\s+/).filter(Boolean)
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
    const counts = new Map<string, number>()
    words.forEach((w) => {
      const clean = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
      if (clean.length > 2 && !STOP.has(clean)) counts.set(clean, (counts.get(clean) || 0) + 1)
    })
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    setKwResult({ words: words.length, sentences, chars: text.length, avg: (words.reduce((a, w) => a + w.length, 0) / Math.max(words.length, 1)).toFixed(1), top })
  }

  const generateTitles = () => {
    if (!topic.trim()) { setTitleError(t('titleError')); return }
    setTitleError('')
    const tp = topic.trim()
    const cap = tp.charAt(0).toUpperCase() + tp.slice(1)
    const templates: Record<string, string[]> = {
      benefit: [`${cap}: get better results in less time`, `${cap} that actually works`, `Why ${tp} matters more than you think`, `The smarter way to handle ${tp}`, `${cap} for people who want clear answers`],
      question: [`What is ${tp} and why does it matter?`, `Is ${tp} worth your time?`, `How does ${tp} really work?`, `Which ${tp} approach fits you best?`],
      how: [`How to start with ${tp} today`, `How to get ${tp} right the first time`, `How ${tp} works, step by step`, `How to choose the right ${tp}`],
      list: [`7 ${tp} ideas worth trying`, `5 common ${tp} mistakes to avoid`, `9 ${tp} tips for beginners`, `6 ${tp} examples to learn from`],
    }
    setTitles(templates[style] || templates.benefit)
  }

  const urlParams = useMemo(() => {
    try {
      const u = new URL(urlInput)
      return [...u.searchParams.entries()]
    } catch { return [] }
  }, [urlInput])

  const copyText = async (s: string) => {
    try { await navigator.clipboard.writeText(s); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* clipboard unavailable */ }
  }

  const lengthNote = (n: number, ideal: [number, number]) => n < ideal[0] ? t('metaShort') : n > ideal[1] ? t('metaLong') : t('metaGood')
  const tabIcon = (tb: Tab) => tb === 'keywords' ? <TextAa size={20} /> : tb === 'meta' ? <MagnifyingGlass size={20} /> : tb === 'titles' ? <ClipboardText size={20} /> : tb === 'url' ? <LinkIcon size={20} /> : <ListChecks size={20} />

  return (
    <div className="min-h-screen bg-white text-[#181818]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg">Skip to content</a>
      <header className="sticky top-4 z-10 mx-auto max-w-6xl px-4">
        <nav className="flex items-center justify-between gap-4 rounded-2xl border border-[#e3e3e3] bg-white/90 px-4 py-3 shadow-sm backdrop-blur motion-base" aria-label="Main">
          <span className="title-1 flex items-center gap-2"><Globe size={22} className="text-[#1d4ed8]" />{t('appName')}</span>
          <button type="button" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="button-sm flex items-center gap-2 rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]" aria-label="Switch language">
            <GlobeHemisphereWest size={18} />{lang === 'en' ? t('langAr') : t('langEn')}
          </button>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4">
        <section className="py-16 md:py-24">
          <p className="caption-2 text-[#1d4ed8]">{t('tagline')}</p>
          <h1 className="heading-1 hero-gradient mt-4 max-w-[680px]">{t('heroTitle')}</h1>
          <p className="body-3 mt-4 max-w-[680px] text-[#555555]">{t('heroSub')}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <button type="button" onClick={() => document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })} className="button-md rounded-xl bg-[#1d4ed8] px-3 py-2 text-white motion-hover hover:bg-[#1e40af] active:scale-[0.98]">{t('ctaStart')}</button>
            <button type="button" onClick={() => setTab('checklist')} className="button-md rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{t('ctaHow')}</button>
          </div>
        </section>

        <section id="tools" className="pb-16">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="SEO tools">
            {TABS.map((tb) => (
              <button key={tb} type="button" role="tab" aria-selected={tab === tb} onClick={() => setTab(tb)} className={`button-sm flex items-center gap-2 rounded-xl px-3 py-2 motion-hover active:scale-[0.98] ${tab === tb ? 'bg-[#181818] text-white' : 'border border-[#e3e3e3] hover:bg-[#f5f5f5]'}`}>
                {tabIcon(tb)}{t(`tab${tb.charAt(0).toUpperCase() + tb.slice(1)}`)}
              </button>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-[#e3e3e3] p-4 md:p-8">
            {tab === 'keywords' && (
              <div>
                <h2 className="heading-5">{t('kwTitle')}</h2>
                <label htmlFor="kw-text" className="title-4 mt-6 block">{t('kwLabel')}</label>
                <textarea id="kw-text" value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={t('kwPlaceholder')} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" />
                {kwError && <p className="body-6 mt-2 text-red-700" role="alert">{kwError}</p>}
                <div className="mt-4 flex gap-4">
                  <button type="button" onClick={analyse} className="button-md rounded-xl bg-[#1d4ed8] px-3 py-2 text-white motion-hover hover:bg-[#1e40af] active:scale-[0.98]">{t('kwAnalyse')}</button>
                  <button type="button" onClick={() => { setText(''); setKwResult(null) }} className="button-md rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{t('clear')}</button>
                </div>
                {kwResult ? (
                  <div className="mt-8">
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                      {[[t('kwWords'), kwResult.words], [t('kwSentences'), kwResult.sentences], [t('kwChars'), kwResult.chars], [t('kwAvgWord'), kwResult.avg]].map(([l, v]) => (
                        <div key={String(l)} className="rounded-xl bg-[#f5f5f5] p-4"><p className="caption-4 text-[#555555]">{l}</p><p className="heading-6 mt-2">{v}</p></div>
                      ))}
                    </div>
                    <h3 className="title-2 mt-8">{t('kwDensity')}</h3>
                    <ul className="mt-4 space-y-2">
                      {kwResult.top.map(([w, c]) => (
                        <li key={w} className="flex items-center gap-4">
                          <span className="body-5 w-32 truncate">{w}</span>
                          <span className="h-2 flex-1 rounded-full bg-[#e3e3e3]"><span className="block h-2 rounded-full bg-[#1d4ed8]" style={{ width: `${Math.min(100, (c / kwResult.words) * 100 * 8)}%` }} /></span>
                          <span className="caption-4 w-12 text-end">{((c / kwResult.words) * 100).toFixed(1)}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="body-6 mt-8 rounded-xl bg-[#f5f5f5] p-4 text-[#555555]">{t('kwEmpty')}</p>
                )}
              </div>
            )}

            {tab === 'meta' && (
              <div>
                <h2 className="heading-5">{t('metaTitle')}</h2>
                <div className="mt-6 grid gap-4">
                  <div><label htmlFor="m-title" className="title-4 block">{t('metaPageTitle')} · {metaTitle.length} {t('metaChars')} · {lengthNote(metaTitle.length, [30, 60])}</label>
                    <input id="m-title" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" /></div>
                  <div><label htmlFor="m-desc" className="title-4 block">{t('metaDesc')} · {metaDesc.length} {t('metaChars')} · {lengthNote(metaDesc.length, [120, 160])}</label>
                    <textarea id="m-desc" value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" /></div>
                  <div><label htmlFor="m-url" className="title-4 block">{t('metaUrl')}</label>
                    <input id="m-url" value={metaUrl} onChange={(e) => setMetaUrl(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" dir="ltr" /></div>
                </div>
                <h3 className="title-2 mt-8">{t('metaGoogle')}</h3>
                <div className="mt-4 rounded-xl border border-[#e3e3e3] p-4">
                  <p className="caption-4 text-[#555555]" dir="ltr">{metaUrl}</p>
                  <p className="title-2 mt-2 text-[#1a0dab]">{metaTitle || '—'}</p>
                  <p className="body-6 mt-2 text-[#555555]">{metaDesc || '—'}</p>
                </div>
                <h3 className="title-2 mt-8">{t('metaSocial')}</h3>
                <div className="mt-4 max-w-md rounded-xl border border-[#e3e3e3] p-4">
                  <div className="h-24 rounded-lg bg-[#dbeafe] flex items-center justify-center"><Globe size={32} className="text-[#1d4ed8]" /></div>
                  <p className="title-3 mt-4">{metaTitle || '—'}</p>
                  <p className="body-6 mt-2 text-[#555555]">{metaDesc || '—'}</p>
                </div>
              </div>
            )}

            {tab === 'titles' && (
              <div>
                <h2 className="heading-5">{t('titleGenTitle')}</h2>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div><label htmlFor="t-topic" className="title-4 block">{t('titleTopic')}</label>
                    <input id="t-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t('titleTopicPh')} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" /></div>
                  <div><label htmlFor="t-style" className="title-4 block">{t('titleStyle')}</label>
                    <select id="t-style" value={style} onChange={(e) => setStyle(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3 bg-white">
                      {['benefit', 'question', 'how', 'list'].map((s) => <option key={s} value={s}>{t(`style${s.charAt(0).toUpperCase() + s.slice(1)}`)}</option>)}
                    </select></div>
                </div>
                {titleError && <p className="body-6 mt-2 text-red-700" role="alert">{titleError}</p>}
                <button type="button" onClick={generateTitles} className="button-md mt-4 rounded-xl bg-[#1d4ed8] px-3 py-2 text-white motion-hover hover:bg-[#1e40af] active:scale-[0.98]">{t('titleGenerate')}</button>
                {titles.length > 0 ? (
                  <div className="mt-8"><h3 className="title-2">{t('titleResults')}</h3>
                    <ul className="mt-4 space-y-2">{titles.map((ti) => (
                      <li key={ti} className="flex items-center justify-between gap-4 rounded-xl border border-[#e3e3e3] p-4">
                        <span className="body-3">{ti}</span>
                        <button type="button" onClick={() => copyText(ti)} className="button-sm flex shrink-0 items-center gap-2 rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]"><Copy size={16} />{t('urlCopy')}</button>
                      </li>))}</ul></div>
                ) : <p className="body-6 mt-8 rounded-xl bg-[#f5f5f5] p-4 text-[#555555]">{t('titleEmpty')}</p>}
              </div>
            )}

            {tab === 'url' && (
              <div>
                <h2 className="heading-5">{t('urlTitle')}</h2>
                <label htmlFor="u-in" className="title-4 mt-6 block">{t('urlInput')}</label>
                <input id="u-in" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" dir="ltr" />
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setUrlOut(slugify(urlInput))} className="button-sm rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{t('urlSlug')}</button>
                  <button type="button" onClick={() => setUrlOut(encodeURI(urlInput))} className="button-sm rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{t('urlEncode')}</button>
                  <button type="button" onClick={() => { try { setUrlOut(decodeURI(urlInput)) } catch { setUrlOut(urlInput) } }} className="button-sm rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{t('urlDecode')}</button>
                </div>
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  {(['source', 'medium', 'campaign'] as const).map((f) => (
                    <div key={f}><label htmlFor={`utm-${f}`} className="title-4 block">{t(`url${f.charAt(0).toUpperCase() + f.slice(1)}`)}</label>
                      <input id={`utm-${f}`} value={utm[f]} onChange={(e) => setUtm({ ...utm, [f]: e.target.value })} className="mt-2 w-full rounded-xl border border-[#e3e3e3] p-4 body-3" /></div>
                  ))}
                </div>
                <button type="button" onClick={() => {
                  try {
                    const u = new URL(urlInput.startsWith('http') ? urlInput : `https://${urlInput}`)
                    u.searchParams.set('utm_source', utm.source); u.searchParams.set('utm_medium', utm.medium); u.searchParams.set('utm_campaign', utm.campaign)
                    setUrlOut(u.toString())
                  } catch { setUrlOut(urlInput) }
                }} className="button-md mt-4 rounded-xl bg-[#1d4ed8] px-3 py-2 text-white motion-hover hover:bg-[#1e40af] active:scale-[0.98]">{t('urlUtm')}</button>
                {urlOut && (
                  <div className="mt-6 rounded-xl bg-[#f5f5f5] p-4">
                    <p className="caption-4 text-[#555555]">{t('urlResult')}</p>
                    <p className="body-3 mt-2 break-all" dir="ltr">{urlOut}</p>
                    <button type="button" onClick={() => copyText(urlOut)} className="button-sm mt-4 flex items-center gap-2 rounded-xl border border-[#e3e3e3] bg-white px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? t('urlCopied') : t('urlCopy')}</button>
                  </div>
                )}
                <h3 className="title-2 mt-8">{t('urlParams')}</h3>
                {urlParams.length > 0 ? (
                  <ul className="mt-4 space-y-2">{urlParams.map(([k, v]) => (
                    <li key={k} className="flex justify-between gap-4 rounded-xl border border-[#e3e3e3] p-4"><span className="body-5">{k}</span><span className="body-6 break-all" dir="ltr">{v}</span></li>))}</ul>
                ) : <p className="body-6 mt-4 rounded-xl bg-[#f5f5f5] p-4 text-[#555555]">{t('urlParamsEmpty')}</p>}
              </div>
            )}

            {tab === 'checklist' && (
              <div>
                <h2 className="heading-5">{t('checkTitle')}</h2>
                <div className="mt-6 flex items-center gap-4">
                  <span className="h-2 flex-1 rounded-full bg-[#e3e3e3]"><span className="block h-2 rounded-full bg-[#1d4ed8] motion-base" style={{ width: `${(doneCount / CHECK_ITEMS.length) * 100}%` }} /></span>
                  <span className="caption-4">{doneCount}/{CHECK_ITEMS.length} · {t('checkProgress')}</span>
                </div>
                <ul className="mt-6 space-y-2">
                  {CHECK_ITEMS.map((k) => (
                    <li key={k}>
                      <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-[#e3e3e3] p-4 motion-hover hover:bg-[#f5f5f5]">
                        <input type="checkbox" checked={!!checks[k]} onChange={() => toggleCheck(k)} className="h-5 w-5 accent-[#1d4ed8]" />
                        <span className="body-3">{CHECK_LABELS[k][lang]}</span>
                        {checks[k] && <CheckCircle size={20} className="ms-auto text-[#1d4ed8]" weight="fill" />}
                      </label>
                    </li>
                  ))}
                </ul>
                {doneCount === CHECK_ITEMS.length && <p className="body-5 mt-6 rounded-xl bg-[#dbeafe] p-4">{t('checkDone')}</p>}
                <button type="button" onClick={() => { setChecks({}); try { localStorage.removeItem('seo-tools-hub-checks') } catch { /* ignore */ } }} className="button-md mt-6 rounded-xl border border-[#e3e3e3] px-3 py-2 motion-hover hover:bg-[#f5f5f5] active:scale-[0.98]">{t('checkReset')}</button>
              </div>
            )}
          </div>
        </section>
      </main>
      <footer className="border-t border-[#e3e3e3] py-8">
        <p className="caption-2 mx-auto max-w-6xl px-4 text-[#555555]">{t('footerNote')}</p>
      </footer>
    </div>
  )
}
