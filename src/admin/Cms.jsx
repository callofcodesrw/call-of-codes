import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons'
import { get, post, put } from '../lib/api'
import { ICON_NAMES } from '../lib/icons'
import { Area, Repeater, StringList, Text, Toggle } from './fields'
import { Failed, Loading } from './Dashboard'

/**
 * The content management screen.
 *
 * It edits one document — the same document the site reads — held as a draft
 * in state until Save. Every section below is a view onto part of that draft;
 * nothing here writes to the server until the button is pressed, so a
 * half-finished edit never reaches the live site.
 */

const TABS = [
  { id: 'settings', label: 'Settings' },
  { id: 'home', label: 'Homepage' },
  { id: 'programs', label: 'Programs' },
  { id: 'services', label: 'Services' },
  { id: 'education', label: 'Education' },
  { id: 'sections', label: 'Sections' },
  { id: 'team', label: 'Team' },
  { id: 'faqs', label: 'FAQs' },
]

export default function Cms() {
  const [params, setParams] = useSearchParams()
  const [state, setState] = useState({ status: 'loading', error: null, source: null })
  const [draft, setDraft] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)

  const tab = TABS.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'settings'

  useEffect(() => {
    get('/api/admin/content')
      .then((payload) => {
        setDraft(payload.content)
        setState({ status: 'ready', error: null, source: payload.source })
      })
      .catch((error) => setState({ status: 'error', error: error.message, source: null }))
  }, [])

  // Leaving with unsaved work is the one mistake worth interrupting for.
  useEffect(() => {
    if (!dirty) return
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (state.status === 'loading') return <Loading />
  if (state.status === 'error') return <Failed message={state.error} />

  /** Replace one top-level section of the draft. */
  const set = (key) => (value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
    setSaved(null)
  }

  /** Replace a field inside a top-level object section. */
  const setIn = (key, field) => (value) => {
    setDraft((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }))
    setDirty(true)
    setSaved(null)
  }

  async function save() {
    setSaving(true)
    try {
      const payload = await put('/api/admin/content', { content: draft })
      setDraft(payload.content)
      setDirty(false)
      setSaved(new Date())
      setState((prev) => ({ ...prev, source: 'cms' }))
    } catch (error) {
      window.alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function reset() {
    if (!window.confirm('Discard every saved edit and go back to the built-in content?')) return
    setSaving(true)
    try {
      const payload = await post('/api/admin/content/reset', {})
      setDraft(payload.content)
      setDirty(false)
      setState((prev) => ({ ...prev, source: 'defaults' }))
    } catch (error) {
      window.alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <header className="page__head page__head--row">
        <div>
          <h1>Content</h1>
          <p>
            Edits here change the live site. Currently serving{' '}
            <strong>{state.source === 'cms' ? 'edited content' : 'the built-in defaults'}</strong>.
          </p>
        </div>

        <div className="page__actions">
          {saved && !dirty && <span className="saved">Saved {saved.toLocaleTimeString()}</span>}
          <button type="button" className="btn btn--ghost btn--sm" onClick={reset} disabled={saving}>
            <span>Reset to defaults</span>
            <Icon name="RotateCcw" size={15} />
          </button>
          <button type="button" className="btn btn--primary btn--md" onClick={save} disabled={!dirty || saving}>
            <span>{saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}</span>
            <Icon name={saving ? 'Loader2' : 'Save'} size={16} className={saving ? 'spin' : ''} />
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Content sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`tabs__tab${tab === item.id ? ' is-active' : ''}`}
            onClick={() => setParams({ tab: item.id }, { replace: true })}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="cms">
        {tab === 'settings' && <Settings draft={draft} set={set} setIn={setIn} />}
        {tab === 'home' && <Home draft={draft} setIn={setIn} />}
        {tab === 'programs' && <Programs value={draft.programs} onChange={set('programs')} />}
        {tab === 'services' && <Services value={draft.serviceGroups} onChange={set('serviceGroups')} />}
        {tab === 'education' && <Education draft={draft} setIn={setIn} />}
        {tab === 'sections' && <Sections draft={draft} setIn={setIn} />}
        {tab === 'team' && <Team draft={draft} setIn={setIn} />}
        {tab === 'faqs' && <Faqs draft={draft} set={set} />}
      </div>
    </div>
  )
}

/* ── Sections ────────────────────────────────────────────────────────────── */

function Settings({ draft, set, setIn }) {
  const s = draft.settings
  return (
    <>
      <Group title="Identity" note="Shown in the footer, in metadata and in emails.">
        <Text label="Brand name" value={s.brand} onChange={setIn('settings', 'brand')} />
        <Text label="Tagline" value={s.tagline} onChange={setIn('settings', 'tagline')} />
        <Area label="Blurb" value={s.blurb} onChange={setIn('settings', 'blurb')} hint="Used as the default meta description." />
      </Group>

      <Group
        title="Public contact"
        note="What visitors see. The mailbox that actually sends the site's email is a server-side setting and is never shown here or on the site."
      >
        <Text label="Public email" value={s.email} onChange={setIn('settings', 'email')} />
        <Text label="Phone (display)" value={s.phone} onChange={setIn('settings', 'phone')} />
        <Text label="WhatsApp number (digits only)" value={s.whatsapp} onChange={setIn('settings', 'whatsapp')} mono />
        <Text label="Location" value={s.location} onChange={setIn('settings', 'location')} />
        <Text label="Address line" value={s.address} onChange={setIn('settings', 'address')} />
      </Group>

      <Group title="Destinations" note="Every external link on the site comes from here.">
        <Text label="Main site" value={s.links.main} onChange={(v) => setIn('settings', 'links')({ ...s.links, main: v })} mono />
        <Text label="Education platform" value={s.links.edtech} onChange={(v) => setIn('settings', 'links')({ ...s.links, edtech: v })} mono />
        <Text label="Arena" value={s.links.arena} onChange={(v) => setIn('settings', 'links')({ ...s.links, arena: v })} mono />
        <Text label="A1A" value={s.links.a1a} onChange={(v) => setIn('settings', 'links')({ ...s.links, a1a: v })} mono />
      </Group>

      <Group title="Social">
        <Repeater
          label="Social links"
          value={s.social}
          onChange={setIn('settings', 'social')}
          titleKey="label"
          addLabel="Add a social link"
          blank={{ id: '', label: '', handle: '', url: '' }}
          schema={[
            { key: 'id', label: 'Id (instagram, whatsapp, …)', mono: true },
            { key: 'label', label: 'Label' },
            { key: 'handle', label: 'Handle shown' },
            { key: 'url', label: 'URL', mono: true },
          ]}
        />
      </Group>

      <Group title="Applications">
        <Toggle
          label="Applications are open"
          value={s.applicationsOpen}
          onChange={setIn('settings', 'applicationsOpen')}
          hint="Turning this off shows a waiting-list notice on the apply page. The form keeps working."
        />
      </Group>

      <Group title="Announcement bar">
        <Repeater
          label="Announcements"
          value={draft.announcements}
          onChange={set('announcements')}
          titleKey="text"
          addLabel="Add an announcement"
          blank={{ id: `a${Date.now()}`, active: false, text: '', ctaLabel: '', ctaHref: '' }}
          schema={[
            { key: 'text', label: 'Text' },
            { key: 'ctaLabel', label: 'Button label' },
            { key: 'ctaHref', label: 'Button link', mono: true },
            { key: 'active', label: 'Show it', type: 'toggle' },
          ]}
        />
      </Group>
    </>
  )
}

function Home({ draft, setIn }) {
  const home = draft.home
  const setHome = (field) => (value) => setIn('home', field)(value)
  const hero = home.hero

  return (
    <>
      <Group title="Hero">
        <Text label="Eyebrow" value={hero.eyebrow} onChange={(v) => setHome('hero')({ ...hero, eyebrow: v })} />
        <Area label="Headline" value={hero.title} onChange={(v) => setHome('hero')({ ...hero, title: v })} rows={2} />
        <Area label="Lede" value={hero.lede} onChange={(v) => setHome('hero')({ ...hero, lede: v })} />
        <div className="af__cols">
          <Text label="Primary button" value={hero.primary.label} onChange={(v) => setHome('hero')({ ...hero, primary: { ...hero.primary, label: v } })} />
          <Text label="Primary link" value={hero.primary.href} onChange={(v) => setHome('hero')({ ...hero, primary: { ...hero.primary, href: v } })} mono />
        </div>
        <div className="af__cols">
          <Text label="Secondary button" value={hero.secondary.label} onChange={(v) => setHome('hero')({ ...hero, secondary: { ...hero.secondary, label: v } })} />
          <Text label="Secondary link" value={hero.secondary.href} onChange={(v) => setHome('hero')({ ...hero, secondary: { ...hero.secondary, href: v } })} mono />
        </div>
        <StringList label="Terminal lines" value={hero.ticker} onChange={(v) => setHome('hero')({ ...hero, ticker: v })} placeholder="Add a line…" />
      </Group>

      <Group title="Stats">
        <Repeater
          label="Hero stats"
          value={home.stats}
          onChange={setHome('stats')}
          titleKey="value"
          addLabel="Add a stat"
          blank={{ id: `s${Date.now()}`, value: '', label: '' }}
          schema={[
            { key: 'value', label: 'Value' },
            { key: 'label', label: 'Label' },
          ]}
        />
      </Group>

      <Group title="Pillars" note="The four cards under “What we do”.">
        <Repeater
          label="Pillars"
          value={home.pillars}
          onChange={setHome('pillars')}
          addLabel="Add a pillar"
          blank={{ id: `p${Date.now()}`, icon: 'Sparkles', title: '', text: '', href: '/', cta: '' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
            { key: 'icon', label: `Icon (${ICON_NAMES.slice(0, 6).join(', ')}, …)`, mono: true },
            { key: 'href', label: 'Link', mono: true },
            { key: 'cta', label: 'Link label' },
          ]}
        />
      </Group>

      <Group title="Marquee">
        <StringList label="Scrolling words" value={home.marquee} onChange={setHome('marquee')} placeholder="Add a word…" />
      </Group>

      <Group title="Audience">
        <Text label="Title" value={home.audience.title} onChange={(v) => setHome('audience')({ ...home.audience, title: v })} />
        <Repeater
          label="Audience groups"
          value={home.audience.items}
          onChange={(v) => setHome('audience')({ ...home.audience, items: v })}
          addLabel="Add a group"
          blank={{ id: `a${Date.now()}`, title: '', text: '' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
      </Group>

      <Group title="Ecosystem">
        <Text label="Title" value={home.ecosystem.title} onChange={(v) => setHome('ecosystem')({ ...home.ecosystem, title: v })} />
        <Area label="Lede" value={home.ecosystem.lede} onChange={(v) => setHome('ecosystem')({ ...home.ecosystem, lede: v })} />
        <Repeater
          label="Platforms"
          value={home.ecosystem.nodes}
          onChange={(v) => setHome('ecosystem')({ ...home.ecosystem, nodes: v })}
          titleKey="name"
          addLabel="Add a platform"
          blank={{ id: `n${Date.now()}`, name: '', role: '', text: '', href: '', domain: '' }}
          schema={[
            { key: 'name', label: 'Name' },
            { key: 'role', label: 'Role' },
            { key: 'text', label: 'Text', type: 'area' },
            { key: 'href', label: 'Link', mono: true },
            { key: 'domain', label: 'Domain shown', mono: true },
          ]}
        />
      </Group>
    </>
  )
}

function Programs({ value, onChange }) {
  return (
    <Group
      title="Programs"
      note="The slug becomes the page address, so changing it changes the URL. Unpublish rather than delete if a program may come back."
    >
      <Repeater
        label="Programs"
        value={value}
        onChange={onChange}
        addLabel="Add a program"
        blank={{
          slug: '',
          level: '',
          title: '',
          summary: '',
          duration: '',
          mode: '',
          audience: '',
          published: false,
          featured: false,
          outcomes: [],
          modules: [],
          stack: [],
        }}
        schema={[
          { key: 'title', label: 'Title' },
          { key: 'slug', label: 'Slug (URL)', mono: true },
          { key: 'level', label: 'Level' },
          { key: 'summary', label: 'Summary', type: 'area' },
          { key: 'duration', label: 'Duration' },
          { key: 'mode', label: 'Mode' },
          { key: 'audience', label: 'Who it is for' },
          { key: 'published', label: 'Published', type: 'toggle' },
          { key: 'outcomes', label: 'Outcomes', type: 'list' },
          { key: 'stack', label: 'Stack (technologies)', type: 'list' },
          {
            key: 'modules',
            label: 'Modules',
            type: 'repeater',
            addLabel: 'Add a module',
            blank: { title: '', text: '' },
            schema: [
              { key: 'title', label: 'Module title' },
              { key: 'text', label: 'Module text', type: 'area' },
            ],
          },
        ]}
      />
    </Group>
  )
}

function Services({ value, onChange }) {
  return (
    <Group title="Service groups" note="Services are grouped on the services page and each one gets its own detail page.">
      <Repeater
        label="Groups"
        value={value}
        onChange={onChange}
        addLabel="Add a group"
        blank={{ id: '', title: '', text: '', icon: 'Boxes', services: [] }}
        schema={[
          { key: 'title', label: 'Group title' },
          { key: 'id', label: 'Group id (anchor)', mono: true },
          { key: 'text', label: 'Group description', type: 'area' },
          { key: 'icon', label: 'Icon', mono: true },
          {
            key: 'services',
            label: 'Services',
            type: 'repeater',
            addLabel: 'Add a service',
            blank: { slug: '', title: '', summary: '', detail: '', icon: 'Code2', deliverables: [], edtech: false },
            schema: [
              { key: 'title', label: 'Title' },
              { key: 'slug', label: 'Slug (URL)', mono: true },
              { key: 'summary', label: 'Summary', type: 'area' },
              { key: 'detail', label: 'Detail', type: 'area' },
              { key: 'icon', label: 'Icon', mono: true },
              { key: 'deliverables', label: 'What it includes', type: 'list' },
              { key: 'edtech', label: 'Also taught on the education platform', type: 'toggle' },
            ],
          },
        ]}
      />
    </Group>
  )
}

function Education({ draft, setIn }) {
  const education = draft.education
  return (
    <>
      <Group title="Education platform">
        <Text label="Title" value={education.title} onChange={setIn('education', 'title')} />
        <Area label="Lede" value={education.lede} onChange={setIn('education', 'lede')} />
        <Area label="Status note" value={education.note} onChange={setIn('education', 'note')} hint="Shown in the banner while the platform is under development." />
      </Group>

      <Group title="Offerings" note="Every button here points at the education platform URL in Settings.">
        <Repeater
          label="Offerings"
          value={education.offerings}
          onChange={setIn('education', 'offerings')}
          addLabel="Add an offering"
          blank={{ id: '', title: '', text: '', cta: 'More info', icon: 'BookOpen', badge: '', featured: false, sponsorable: false }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
            { key: 'cta', label: 'Button label' },
            { key: 'icon', label: 'Icon', mono: true },
            { key: 'badge', label: 'Badge (e.g. Free)' },
            { key: 'featured', label: 'Feature this one', type: 'toggle' },
            { key: 'sponsorable', label: 'Show “Sponsorship available”', type: 'toggle' },
          ]}
        />
      </Group>

      <Group title="Certificates">
        <Text label="Title" value={education.certificates.title} onChange={(v) => setIn('education', 'certificates')({ ...education.certificates, title: v })} />
        <Area
          label="Text"
          value={education.certificates.text}
          onChange={(v) => setIn('education', 'certificates')({ ...education.certificates, text: v })}
          rows={4}
          hint="Be careful here: only promise certificates where the criteria genuinely exist."
        />
      </Group>
    </>
  )
}

function Sections({ draft, setIn }) {
  return (
    <>
      <Group title="Project journey" note="The Idea → Present path used on the homepage, programs and mentoring.">
        <Text label="Title" value={draft.journey.title} onChange={setIn('journey', 'title')} />
        <Area label="Lede" value={draft.journey.lede} onChange={setIn('journey', 'lede')} />
        <Repeater
          label="Stages"
          value={draft.journey.stages}
          onChange={setIn('journey', 'stages')}
          titleKey="name"
          addLabel="Add a stage"
          blank={{ id: '', name: '', text: '' }}
          schema={[
            { key: 'name', label: 'Stage' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
      </Group>

      <Group title="Consulting">
        <Text label="Title" value={draft.consulting.title} onChange={setIn('consulting', 'title')} />
        <Area label="Lede" value={draft.consulting.lede} onChange={setIn('consulting', 'lede')} />
        <Repeater
          label="Areas"
          value={draft.consulting.areas}
          onChange={setIn('consulting', 'areas')}
          addLabel="Add an area"
          blank={{ id: '', title: '', text: '' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
        <Repeater
          label="Process"
          value={draft.consulting.process}
          onChange={setIn('consulting', 'process')}
          addLabel="Add a step"
          blank={{ id: '', title: '', text: '' }}
          schema={[
            { key: 'title', label: 'Step' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
      </Group>

      <Group title="Mentoring">
        <Text label="Title" value={draft.mentoring.title} onChange={setIn('mentoring', 'title')} />
        <Area label="Lede" value={draft.mentoring.lede} onChange={setIn('mentoring', 'lede')} />
        <Repeater
          label="Who we mentor"
          value={draft.mentoring.who}
          onChange={setIn('mentoring', 'who')}
          addLabel="Add a group"
          blank={{ id: '', title: '', text: '' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
        <Repeater
          label="What we help with"
          value={draft.mentoring.support}
          onChange={setIn('mentoring', 'support')}
          addLabel="Add support area"
          blank={{ id: '', title: '', icon: 'Check' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'icon', label: 'Icon', mono: true },
          ]}
        />
        <Repeater
          label="Formats"
          value={draft.mentoring.formats}
          onChange={setIn('mentoring', 'formats')}
          addLabel="Add a format"
          blank={{ id: '', title: '', text: '' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
      </Group>

      <Group title="Career pipeline" note="Keep the wording here honest — opportunity and visibility, never guaranteed jobs or income.">
        <Text label="Title" value={draft.career.title} onChange={setIn('career', 'title')} />
        <Area label="Lede" value={draft.career.lede} onChange={setIn('career', 'lede')} />
        <Area label="What we promise" value={draft.career.promise} onChange={setIn('career', 'promise')} rows={4} />
        <Repeater
          label="What the Arena gives"
          value={draft.career.items}
          onChange={setIn('career', 'items')}
          addLabel="Add an item"
          blank={{ id: '', title: '', text: '', icon: 'Target' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
            { key: 'icon', label: 'Icon', mono: true },
          ]}
        />
      </Group>

      <Group title="About">
        <Text label="Title" value={draft.about.title} onChange={setIn('about', 'title')} />
        <Area label="Lede" value={draft.about.lede} onChange={setIn('about', 'lede')} />
        <StringList label="Story paragraphs" value={draft.about.story} onChange={setIn('about', 'story')} placeholder="Add a paragraph…" />
        <Repeater
          label="Values"
          value={draft.about.values}
          onChange={setIn('about', 'values')}
          addLabel="Add a value"
          blank={{ id: '', title: '', text: '' }}
          schema={[
            { key: 'title', label: 'Title' },
            { key: 'text', label: 'Text', type: 'area' },
          ]}
        />
      </Group>
    </>
  )
}

function Team({ draft, setIn }) {
  return (
    <Group title="Leadership" note="Order decides where each person appears. Lower numbers come first.">
      <Repeater
        label="Team"
        value={draft.about.team}
        onChange={setIn('about', 'team')}
        titleKey="handle"
        addLabel="Add a team member"
        blank={{ id: '', handle: '', role: '', focus: '', text: '', order: 99 }}
        schema={[
          { key: 'handle', label: 'Handle' },
          { key: 'role', label: 'Role' },
          { key: 'focus', label: 'Focus areas' },
          { key: 'text', label: 'Description', type: 'area' },
          { key: 'order', label: 'Order', mono: true },
        ]}
      />
    </Group>
  )
}

function Faqs({ draft, set }) {
  return (
    <Group title="Frequently asked questions">
      <Repeater
        label="Questions"
        value={draft.faqs}
        onChange={set('faqs')}
        titleKey="q"
        addLabel="Add a question"
        blank={{ id: `q${Date.now()}`, q: '', a: '' }}
        schema={[
          { key: 'q', label: 'Question' },
          { key: 'a', label: 'Answer', type: 'area', rows: 4 },
        ]}
      />
    </Group>
  )
}

function Group({ title, note, children }) {
  return (
    <section className="cms__group">
      <h2>{title}</h2>
      {note && <p className="cms__note">{note}</p>}
      <div className="cms__fields">{children}</div>
    </section>
  )
}
