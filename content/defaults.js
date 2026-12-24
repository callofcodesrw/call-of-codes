/**
 * The whole website in one object.
 *
 * Every page reads from here, the admin CMS edits a copy of it in the store,
 * and the prerenderer walks it to write per-route metadata. Nothing on the
 * site is written twice: change a programme title here (or in /admin) and it
 * changes in the nav, on the card, on the detail page and in the sitemap.
 *
 * Shared by the browser bundle and the serverless functions, so keep it plain
 * data — no imports, no JSX, no browser globals.
 */

/** Every destination outside this codebase, in one place. */
export const links = {
  main: 'https://www.callofcodesrw.com',
  edtech: 'https://edtech.callofcodesrw.com',
  arena: 'https://arena.callofcodesrw.com',
  a1a: 'https://aba1.art',
}

export const defaults = {
  /* ── Settings ─────────────────────────────────────────────────────────── */
  settings: {
    brand: 'Call of Codes',
    tagline: 'Code. Create. Elevate.',
    // Short sentence used as the default meta description and OG blurb.
    blurb:
      'Project-based technology training, consulting and software development in Kigali. We help learners and organisations turn ideas into working technology.',
    // Public-facing contact — a real, monitored mailbox. The account that
    // actually sends the site's mail is a server-side credential and is never
    // shown here or returned by the API.
    email: 'callofcodesarmy@gmail.com',
    phone: '+250 793 754 490',
    whatsapp: '250793754490',
    location: 'Kigali, Rwanda',
    address: 'Zaria Court, Remera · Deco Center, Nyarutarama',
    links,
    social: [
      {
        id: 'instagram',
        label: 'Instagram',
        handle: '@callofcodes_',
        url: 'https://www.instagram.com/callofcodes_/',
      },
      {
        id: 'whatsapp',
        label: 'WhatsApp',
        handle: '+250 793 754 490',
        url: 'https://wa.me/250793754490',
      },
    ],
    // The parent company. Rendered once, in the footer, as a custodial
    // relationship — not as a product in the ecosystem.
    parent: {
      name: 'A1A',
      href: links.a1a,
      line: 'Call of Codes is part of A1A',
    },

    // Flip to false from /admin when a cohort closes; the apply form then
    // explains the wait instead of pretending places are open.
    applicationsOpen: true,
  },

  /* ── Announcements ────────────────────────────────────────────────────── */
  announcements: [
    {
      id: 'cohort',
      active: true,
      text: 'Applications are open for the next project-based cohort.',
      ctaLabel: 'Apply now',
      ctaHref: '/apply',
    },
  ],

  /* ── Home ─────────────────────────────────────────────────────────────── */
  home: {
    hero: {
      eyebrow: 'Kigali, Rwanda',
      title: 'From learning to building. From projects to opportunity.',
      lede: 'Call of Codes is a project-based technology school and studio. We train people to build real software, adopt AI deliberately, finish the projects they are stuck on, and take that work into the technology economy.',
      primary: { label: 'Apply for training', href: '/apply' },
      secondary: { label: 'Explore programs', href: '/programs' },
      tertiary: { label: 'Enter the Arena', href: links.arena },
      // The terminal strip under the hero.
      ticker: [
        'build.real_projects()',
        'ai.adopt({ deliberately: true })',
        'project.finish()',
        'portfolio.ship()',
        'career.open()',
      ],
    },
    stats: [
      { id: 'model', value: '100%', label: 'Project-based — you leave with work, not notes' },
      { id: 'levels', value: 'Y4 → Uni', label: 'Secondary, university and junior developers' },
      { id: 'modes', value: '2 modes', label: 'On-site in Kigali and online' },
    ],
    pillars: [
      {
        id: 'learn',
        icon: 'GraduationCap',
        title: 'Learn by building',
        text: 'Every module ends in something that runs. Fundamentals are taught against a project you are actually shipping, not a slide deck you are copying.',
        href: '/programs',
        cta: 'See the programs',
      },
      {
        id: 'ai',
        icon: 'Sparkles',
        title: 'Adopt AI deliberately',
        text: 'AI belongs in a modern workflow. We teach where it speeds you up, where it quietly costs you, and how to keep judgement on your side of the keyboard.',
        href: '/training',
        cta: 'AI & automation training',
      },
      {
        id: 'finish',
        icon: 'Rocket',
        title: 'Finish what you started',
        text: 'Most people do not fail at learning — they stall between the theory and a working build. We work with you from planning through deployment and presentation.',
        href: '/mentoring',
        cta: 'Get mentored',
      },
      {
        id: 'build',
        icon: 'Boxes',
        title: 'Build for organisations',
        text: 'The same team that trains also ships: software, websites, mobile apps, automation and infrastructure for organisations that need the work done properly.',
        href: '/services',
        cta: 'Our services',
      },
    ],
    marquee: [
      'PROJECT-BASED TRAINING',
      'AI ADOPTION',
      'SOFTWARE DEVELOPMENT',
      'MENTORING',
      'CONSULTING',
      'INTERNSHIPS',
      'KIGALI',
    ],
    audience: {
      title: 'Who this is for',
      items: [
        {
          id: 'secondary',
          title: 'Secondary school students',
          text: 'Year 4 to Year 6 in technical schools, learning the fundamentals properly and arriving at national exams with real projects behind them.',
        },
        {
          id: 'university',
          title: 'University students',
          text: 'Software engineering and IT students with an idea, a deadline and no clear path from the proposal to a working system.',
        },
        {
          id: 'junior',
          title: 'Junior developers',
          text: 'People who can code a little and need a portfolio, a workflow and the professional habits that make them employable.',
        },
        {
          id: 'orgs',
          title: 'Organisations',
          text: 'Teams that need software built, processes automated, or an honest technical opinion before they spend money.',
        },
      ],
    },
    ecosystem: {
      title: 'One ecosystem, three doors',
      lede: 'Call of Codes is the main platform. Learning lives on the education platform. Competition, visibility and opportunity live in the Arena.',
      nodes: [
        {
          id: 'main',
          name: 'Call of Codes',
          role: 'Main platform',
          text: 'Training, services, consulting and mentoring.',
          href: '/',
          domain: 'callofcodesrw.com',
        },
        {
          id: 'edtech',
          name: 'Call of Codes EdTech',
          role: 'Education platform',
          text: 'Freemium and premium courses, Vibe Coder, AI automation, business packages.',
          href: links.edtech,
          domain: 'edtech.callofcodesrw.com',
        },
        {
          id: 'arena',
          name: 'The Colosseum',
          role: 'Career & competition',
          text: 'Hackathons, challenges, visibility and the route to real opportunity.',
          href: links.arena,
          domain: 'arena.callofcodesrw.com',
        },
      ],
    },
  },

  /* ── The journey (Idea → Present) ─────────────────────────────────────── */
  journey: {
    title: 'From idea to finished project',
    lede: 'The gap nobody teaches is the one between "I know the theory" and "I have a working project." This is the path we walk with you.',
    stages: [
      { id: 'idea', name: 'Idea', text: 'Turn a vague ambition into a scoped, buildable problem statement.' },
      { id: 'planning', name: 'Planning', text: 'Requirements, milestones and an honest schedule you can actually hit.' },
      { id: 'design', name: 'Design', text: 'Screens, flows and data — decided before you write throwaway code.' },
      { id: 'architecture', name: 'Architecture', text: 'Stack, structure and boundaries chosen for the project you have, not the one in a tutorial.' },
      { id: 'build', name: 'Build', text: 'Weekly, reviewed progress — with AI used where it earns its place.' },
      { id: 'test', name: 'Test', text: 'Does it work for someone who is not you? Bugs, edge cases and real data.' },
      { id: 'deploy', name: 'Deploy', text: 'Live, on a real domain, with the environment and secrets handled properly.' },
      { id: 'present', name: 'Present', text: 'Documentation, a demo and a defence you can stand behind.' },
    ],
  },

  /* ── Programs ─────────────────────────────────────────────────────────── */
  programs: [
    {
      slug: 'year-4-frontend-foundations',
      level: 'Year 4',
      title: 'Frontend Foundations',
      summary:
        'The first real footing: how a computer runs your instructions, and how to put something on a screen that other people can use.',
      duration: '12 weeks',
      mode: 'On-site & online',
      audience: 'Year 4 technical school students and complete beginners',
      published: true,
      featured: true,
      outcomes: [
        'A personal site and two small web projects, deployed and shareable',
        'Comfort reading and writing code without copying it line by line',
        'A habit of breaking problems down before typing',
      ],
      modules: [
        { title: 'Programming fundamentals', text: 'Variables, control flow, functions and how a program actually executes.' },
        { title: 'HTML & CSS', text: 'Structure and layout — semantic markup, the box model, flexbox and grid, responsive from the first line.' },
        { title: 'JavaScript basics', text: 'The DOM, events, state and the browser as a runtime you can reason about.' },
        { title: 'Problem solving', text: 'Reading a problem, decomposing it, and testing your own thinking before your code.' },
        { title: 'Introductory data structures', text: 'Arrays, objects, maps and when each one is the right container.' },
        { title: 'Introductory algorithms', text: 'Searching, sorting and complexity — enough to make good choices, not to win contests.' },
        { title: 'The beginner roadmap', text: 'What to learn next, in what order, and how to keep going without a teacher in the room.' },
      ],
    },
    {
      slug: 'year-5-backend-stack',
      level: 'Year 5',
      title: 'Backend Stack',
      summary:
        'Everything behind the screen: servers, data, identity and getting an application onto the internet.',
      duration: '14 weeks',
      mode: 'On-site & online',
      audience: 'Year 5 students who have finished the foundations',
      published: true,
      featured: true,
      // Kept in the CMS so the stack can change with the market without a
      // code change.
      stack: ['Node.js', 'Express', 'PostgreSQL', 'REST APIs', 'Git & GitHub', 'Docker basics'],
      outcomes: [
        'A working API with a database behind it and a frontend in front of it',
        'An application deployed to a real environment with real configuration',
        'Version control and collaboration habits that survive a team',
      ],
      modules: [
        { title: 'Server-side programming', text: 'Request, response, routing and the runtime your code lives in.' },
        { title: 'APIs', text: 'Designing endpoints other people can use, and consuming ones you did not write.' },
        { title: 'Databases', text: 'Modelling data, querying it, and the relational thinking that keeps it honest.' },
        { title: 'Authentication concepts', text: 'Sessions, tokens, hashing and why you never store a password as text.' },
        { title: 'Application architecture', text: 'Layers, boundaries and structuring a codebase that can grow.' },
        { title: 'Deployment basics', text: 'Environments, secrets, logs and shipping without breaking what already works.' },
      ],
    },
    {
      slug: 'year-6-projects-and-exams',
      level: 'Year 6',
      title: 'Projects & Exam Readiness',
      summary:
        'The final year, taken seriously: national examinations, an advanced project and the first step into professional work.',
      duration: '16 weeks',
      mode: 'On-site & online',
      audience: 'Year 6 candidates and internship-bound students',
      published: true,
      featured: true,
      outcomes: [
        'A complete, defended final project',
        'Exam preparation grounded in practice, not memorisation',
        'A portfolio and CV ready for an internship application',
      ],
      modules: [
        { title: 'National examination preparation', text: 'The syllabus worked through by building, so the answers are understood rather than recalled.' },
        { title: 'Advanced project', text: 'A larger build carried from proposal to defence with weekly review.' },
        { title: 'Internship readiness', text: 'How teams work, how to be useful in week one, and how to ask good questions.' },
        { title: 'Portfolio completion', text: 'Three projects documented well enough that a stranger understands them.' },
        { title: 'Transition', text: 'Applications, interviews and where to aim next — including the Arena.' },
      ],
    },
    {
      slug: 'university-project-lab',
      level: 'University',
      title: 'University Project Lab',
      summary:
        'For students with an idea, a supervisor and a deadline — and no clear route from the proposal to a system that runs.',
      duration: 'Per project · 8–20 weeks',
      mode: 'Mentor-led, on-site & online',
      audience: 'Software engineering, IT and related students',
      published: true,
      featured: true,
      outcomes: [
        'A final-year project that builds, runs and can be demonstrated live',
        'Documentation and a defence you did not write the night before',
        'A repository that reads like professional work',
      ],
      modules: [
        { title: 'Scoping', text: 'Cutting an over-ambitious proposal down to something deliverable — without losing the idea.' },
        { title: 'Architecture review', text: 'Choosing a stack you can finish in, and structuring it before it structures you.' },
        { title: 'Supervised build', text: 'Weekly checkpoints, code review and unblocking when you stall.' },
        { title: 'AI-assisted workflow', text: 'Using AI to move faster on the parts that are not the point, while you own the parts that are.' },
        { title: 'Deployment & documentation', text: 'Live hosting, a README that earns marks, and a demo that does not crash.' },
      ],
    },
    {
      slug: 'internship-program',
      level: 'Internship',
      title: 'Industrial Attachment Program',
      summary:
        'A supervised placement where you work on real briefs, with the paperwork your school actually requires.',
      duration: '4–12 weeks',
      mode: 'On-site in Kigali, hybrid available',
      audience: 'Secondary and university students on placement',
      published: true,
      featured: true,
      outcomes: [
        'Real tasks on real projects, reviewed by working engineers',
        'Official internship signing, stamping and supervision visits',
        'A reference and a portfolio piece at the end of it',
      ],
      modules: [
        { title: 'Onboarding', text: 'Tools, workflow and the standards the team works to.' },
        { title: 'Project assignment', text: 'Placed on live work matched to your level, not filing.' },
        { title: 'Code review', text: 'Your work read by someone senior, every week.' },
        { title: 'Reporting', text: 'The logbook, report and supervision documentation your institution needs.' },
      ],
    },
  ],

  /* ── Services ─────────────────────────────────────────────────────────── */
  serviceGroups: [
    {
      id: 'digital-products',
      title: 'Digital Products',
      text: 'The things people use every day — designed, built and maintained.',
      icon: 'AppWindow',
      services: [
        {
          slug: 'software-development',
          title: 'Software Development',
          summary: 'Custom systems built around how your organisation actually works.',
          detail:
            'Requirements, architecture, build and handover. We work in small reviewed increments so you can see progress rather than wait for a reveal.',
          deliverables: [
            'Discovery & scoping',
            'Architecture and data model',
            'Iterative build with review',
            'Deployment, documentation and handover',
          ],
          icon: 'Code2',
        },
        {
          slug: 'website-development',
          title: 'Website Development',
          summary: 'Fast, responsive, accessible sites that hold up on a phone in Kigali.',
          detail:
            'Marketing sites, portals and web applications — built for performance and search, with a content setup your team can actually update.',
          deliverables: [
            'Design and content structure',
            'Responsive implementation',
            'SEO and performance pass',
            'CMS or admin for your team',
          ],
          icon: 'Globe',
        },
        {
          slug: 'mobile-applications',
          title: 'Mobile Applications',
          summary: 'Android and cross-platform apps, from prototype to store.',
          detail:
            'We build mobile products where the phone is the primary device — offline behaviour, data cost and low-end hardware treated as requirements, not afterthoughts.',
          deliverables: ['Prototype and user flows', 'Cross-platform build', 'Store release support', 'Analytics and iteration'],
          icon: 'Smartphone',
        },
        {
          slug: 'desktop-applications',
          title: 'Desktop Applications',
          summary: 'Tools that run on the machine, for work that never leaves the office.',
          detail:
            'Windows, macOS and Linux applications for point-of-sale, records, lab and production environments where a browser is not the right answer.',
          deliverables: ['Platform assessment', 'Application build', 'Installer and update channel', 'Support handover'],
          icon: 'Monitor',
        },
        {
          slug: 'saas-development',
          title: 'SaaS Development',
          summary: 'Multi-tenant products with billing, accounts and an admin that works.',
          detail:
            'From a first paying customer to a platform: tenancy, subscriptions, permissions and the operational tooling a SaaS needs to survive its own growth.',
          deliverables: ['Product and tenancy model', 'Subscription and payment flow', 'Admin and analytics', 'Scaling plan'],
          icon: 'Layers',
        },
      ],
    },
    {
      id: 'intelligent-systems',
      title: 'Intelligent Systems',
      text: 'AI put to work on real processes — and taught to the people who will run it.',
      icon: 'BrainCircuit',
      services: [
        {
          slug: 'ai-automation',
          title: 'AI Automation',
          summary: 'Automate the repetitive work that is quietly costing you weeks.',
          detail:
            'We map a process, find the parts a machine should be doing, and build the automation around your existing tools — with a human where judgement is required.',
          deliverables: ['Process mapping', 'Automation architecture', 'Implementation and integration', 'Monitoring and handover'],
          icon: 'Workflow',
          edtech: true,
        },
        {
          slug: 'ai-training',
          title: 'AI Training',
          summary: 'Teach your team to use AI well instead of nervously.',
          detail:
            'Practical sessions for staff and students: prompting that works, tooling that fits the job, verification habits, and where AI should not be trusted.',
          deliverables: ['Team assessment', 'Hands-on workshops', 'Workflow templates', 'Follow-up review'],
          icon: 'Sparkles',
          edtech: true,
        },
      ],
    },
    {
      id: 'emerging-technology',
      title: 'Emerging Technology',
      text: 'The work at the edge — where hardware, play and immersion meet software.',
      icon: 'Cpu',
      services: [
        {
          slug: 'game-development',
          title: 'Game Development',
          summary: 'Playable products, simulations and gamified training.',
          detail:
            'Small, finishable games and interactive experiences — including gamified learning for organisations that need people to actually pay attention.',
          deliverables: ['Concept and mechanics', 'Prototype', 'Production build', 'Release'],
          icon: 'Gamepad2',
        },
        {
          slug: 'vr-development',
          title: 'VR Development',
          summary: 'Immersive training and demonstration environments.',
          detail:
            'Virtual environments for training, showcase and simulation, built where being inside the scene genuinely teaches better than watching it.',
          deliverables: ['Use-case validation', 'Environment build', 'Device testing', 'Deployment'],
          icon: 'Glasses',
        },
        {
          slug: 'iot',
          title: 'IoT',
          summary: 'Connected devices that report something worth knowing.',
          detail:
            'Sensors, gateways and dashboards — from a single monitored room to a fleet of devices, with the data path designed before the hardware is bought.',
          deliverables: ['Sensor and connectivity plan', 'Device firmware', 'Data pipeline and dashboard', 'Field rollout'],
          icon: 'Radio',
        },
        {
          slug: 'embedded-systems',
          title: 'Embedded Systems',
          summary: 'Software written close to the metal.',
          detail:
            'Microcontroller and single-board work for products, laboratories and teaching — where memory, power and timing are the constraints that matter.',
          deliverables: ['Hardware selection', 'Firmware development', 'Testing and calibration', 'Documentation'],
          icon: 'CircuitBoard',
        },
      ],
    },
    {
      id: 'infrastructure',
      title: 'Infrastructure',
      text: 'The ground everything else stands on.',
      icon: 'Server',
      services: [
        {
          slug: 'cloud-computing',
          title: 'Cloud Computing',
          summary: 'Hosting, environments and cost that make sense at your size.',
          detail:
            'Setting up and migrating workloads with sane environments, backups and access control — sized for the organisation you are, not the one in the vendor case study.',
          deliverables: ['Assessment and plan', 'Migration or setup', 'Backup and recovery', 'Cost review'],
          icon: 'Cloud',
        },
        {
          slug: 'infrastructure-engineering',
          title: 'Infrastructure & DevOps',
          summary: 'Deployment pipelines, monitoring and the boring things that prevent outages.',
          detail:
            'CI/CD, environment management, observability and security hygiene — so releases are routine and failures are visible before your users find them.',
          deliverables: ['Pipeline setup', 'Environment and secret management', 'Monitoring and alerting', 'Runbooks'],
          icon: 'Network',
        },
      ],
    },
  ],

  /* ── Education platform ───────────────────────────────────────────────── */
  education: {
    title: 'The education platform',
    lede: 'Structured learning lives on its own platform at edtech.callofcodesrw.com — courses, tracks and packages you can start on your own time.',
    note: 'The education platform is being built. Everything below is what it opens with.',
    offerings: [
      {
        id: 'freemium',
        title: 'Freemium Courses',
        text: 'Free entry points into programming and practical development. Enough to find out whether this is for you, and to arrive at a paid programme already moving.',
        cta: 'Start free',
        icon: 'BookOpen',
        badge: 'Free',
      },
      {
        id: 'premium',
        title: 'Premium Courses',
        text: 'Deeper, structured tracks with guided projects, review and a defined outcome at the end of each one.',
        cta: 'See the courses',
        icon: 'GraduationCap',
      },
      {
        id: 'vibe-coder',
        title: 'Vibe Coder Package',
        text: 'For creators and founders who can describe the product but not yet build it. AI-assisted development done properly: rapid prototyping, frontend, backend, deployment and debugging — with enough understanding to stay in control of what you ship.',
        cta: 'Join Vibe Coder',
        icon: 'Wand2',
        featured: true,
      },
      {
        id: 'ai-automation',
        title: 'AI Automation',
        text: 'Workflow automation, AI-powered business processes, productivity systems and the architecture behind them — taught as implementation, not theory.',
        cta: 'More info',
        icon: 'Workflow',
      },
      {
        id: 'business',
        title: 'Business Package',
        text: 'A technology package for organisations: training a team, automating a process and building the internal capacity to keep it running. Sponsorship is available for qualifying organisations and cohorts.',
        cta: 'Apply for course',
        icon: 'Briefcase',
        sponsorable: true,
      },
    ],
    certificates: {
      title: 'Certificates you can prove',
      text: 'Selected programmes issue a certificate when the completion criteria for that programme are met — attendance, submitted project work and assessment. Criteria are published per programme, and not every programme carries a certificate.',
      // Kept as separate fields rather than one paragraph: the verification
      // mechanism and the fee are the two things people actually ask about,
      // and each needs to be editable in /admin without rewriting the other.
      verification:
        'Every certificate we issue carries an embedded QR code. Scanning it opens the record for that certificate — the holder, the programme and the date it was awarded — so an employer, a university or an internship supervisor can confirm it is real in seconds instead of emailing us. A certificate with no scannable code did not come from us.',
      signing:
        'Certificates are signed and stamped by Call of Codes. For internships and school-supervised placements we also complete, sign and stamp your institution’s own forms and receive supervision visits.',
      fees:
        'Issuing, signing and verified reissue may carry a fee, charged after the training, internship or course is complete — never before. Whether a fee applies and what it is depends on the programme; the team confirms it with you in writing before anything is issued.',
      points: [
        { id: 'qr', icon: 'ShieldCheck', title: 'QR-verified', text: 'Scan the code, see the record. No phone call, no email chain.' },
        { id: 'signed', icon: 'FileText', title: 'Signed & stamped', text: 'Including your institution’s own internship and supervision forms.' },
        { id: 'earned', icon: 'ListChecks', title: 'Earned, not attended', text: 'Published completion criteria — project work and assessment, not a register.' },
        { id: 'fee', icon: 'Coins', title: 'Any fee comes after', text: 'Charges, where they apply, are confirmed in writing once you have finished.' },
      ],
    },
  },

  /* ── Consulting ───────────────────────────────────────────────────────── */
  consulting: {
    title: 'Technology consulting',
    lede: 'A practical technical partner for organisations deciding what to build, what to automate, and what to stop paying for.',
    areas: [
      {
        id: 'digital-transformation',
        title: 'Digital transformation',
        text: 'Moving a paper or spreadsheet process onto something maintainable, in an order that does not stop the business.',
      },
      {
        id: 'ai-adoption',
        title: 'AI adoption',
        text: 'Where AI genuinely helps your organisation, what it will cost, and the policy your team needs around it.',
      },
      {
        id: 'automation',
        title: 'Automation opportunities',
        text: 'An audit of the repetitive work in your operation and what it is worth automating first.',
      },
      {
        id: 'software-architecture',
        title: 'Software architecture',
        text: 'A second opinion on a system you are about to build — or a rescue plan for one you already have.',
      },
      {
        id: 'product-strategy',
        title: 'Product strategy',
        text: 'What to build first, what to cut, and how to tell whether it worked.',
      },
      {
        id: 'project-planning',
        title: 'Technology project planning',
        text: 'Scope, budget, sequencing and the risks nobody wrote down.',
      },
      {
        id: 'infrastructure-strategy',
        title: 'Infrastructure strategy',
        text: 'Hosting, environments, backup and cost — decided deliberately rather than inherited.',
      },
      {
        id: 'startup-direction',
        title: 'Startup technical direction',
        text: 'For founders without a technical co-founder: what to build, who to hire, and what you are being quoted for.',
      },
    ],
    process: [
      { id: 'call', title: 'Intro call', text: 'Thirty minutes on what you are trying to do. No charge.' },
      { id: 'review', title: 'Review', text: 'We look at what exists — systems, processes, code, costs.' },
      { id: 'recommendation', title: 'Recommendation', text: 'A written position: options, trade-offs, cost and a sequence.' },
      { id: 'support', title: 'Support', text: 'We implement it, support your team implementing it, or hand it over. Your call.' },
    ],
  },

  /* ── Mentoring ────────────────────────────────────────────────────────── */
  mentoring: {
    title: 'Mentoring',
    lede: 'One-to-one and small-group support for people who are building something and have run out of road.',
    who: [
      { id: 'technical-secondary', title: 'Technical secondary students', text: 'Year 4 to Year 6, on school projects and the fundamentals underneath them.' },
      { id: 'university', title: 'University students', text: 'Coursework, capstones and final-year projects that have to be defended.' },
      { id: 'junior-devs', title: 'Junior developers', text: 'First jobs, first codebases, and the habits that turn a coder into an engineer.' },
      { id: 'builders', title: 'Aspiring builders', text: 'People with an idea and no formal training, working out where to start.' },
      { id: 'stuck', title: 'Anyone stuck mid-project', text: 'The build compiles, the deadline is close, and the last 30% will not come together.' },
    ],
    support: [
      { id: 'planning', title: 'Project planning', icon: 'ListChecks' },
      { id: 'debugging', title: 'Debugging', icon: 'Bug' },
      { id: 'architecture', title: 'Architecture', icon: 'Blocks' },
      { id: 'portfolio', title: 'Portfolio direction', icon: 'FolderGit2' },
      { id: 'completion', title: 'Project completion', icon: 'CircleCheck' },
      { id: 'internship', title: 'Internship preparation', icon: 'Briefcase' },
      { id: 'ai-workflow', title: 'AI-assisted workflows', icon: 'Sparkles' },
    ],
    formats: [
      { id: 'session', title: 'Single session', text: 'One focused hour on a specific blocker.' },
      { id: 'sprint', title: 'Project sprint', text: 'Weekly sessions for the length of a project, from planning to defence.' },
      { id: 'group', title: 'Small group', text: 'Two to five people working on related projects, mentored together.' },
    ],
  },

  /* ── Career pipeline ──────────────────────────────────────────────────── */
  career: {
    title: 'Career pipeline & opportunity',
    lede: 'Learning is only half of it. The Colosseum is where the work gets seen — hackathons, challenges, collaboration and the connections that follow.',
    // Deliberately careful wording: opportunity, not a promise of employment.
    promise:
      'Explore opportunities to build experience, demonstrate skills, compete, collaborate, and connect your work to potential economic opportunities. We do not guarantee employment or income — we build the route and the visibility.',
    items: [
      { id: 'competitions', title: 'Competitions', text: 'Bi-weekly hackathons and monthly finals against real briefs and a clock.', icon: 'Swords' },
      { id: 'visibility', title: 'Project visibility', text: 'Your work in front of people who are looking for builders.', icon: 'Eye' },
      { id: 'discovery', title: 'Talent discovery', text: 'Consistent performance in the Arena is how our own team gets recruited.', icon: 'Search' },
      { id: 'progression', title: 'Career progression', text: 'A record of finished work that reads better than a certificate.', icon: 'TrendingUp' },
      { id: 'earning', title: 'Earning opportunities', text: 'Bounties, prizes and client briefs routed to people who have proven they finish.', icon: 'Coins' },
      { id: 'challenges', title: 'Real challenges', text: 'Problems posted by organisations, solved by teams from the ecosystem.', icon: 'Target' },
    ],
    cta: { label: 'Enter the Arena', href: links.arena },
  },

  /* ── About ────────────────────────────────────────────────────────────── */
  about: {
    title: 'We build people who build things',
    lede: 'Call of Codes started in Kigali because there was a gap between what people were being taught and what the technology economy actually pays for. We closed it the only way that works: by making everyone build.',
    story: [
      'Most technology education stops at explanation. You attend, you understand, you pass — and then you sit in front of an empty editor and nothing happens. The distance between understanding a concept and shipping something with it is where almost everyone gets lost.',
      'So we organised everything around the project. Fundamentals are taught against something you are building. AI is taught as a tool inside a real workflow. Mentoring exists specifically for the part where you get stuck. And the studio side of the organisation ships client work, which keeps the training honest — we teach the way we actually work.',
      'The ecosystem grew from there. The education platform makes the learning available on your own time. The Colosseum turns finished work into visibility and opportunity. All of it from Rwanda, aimed outward.',
    ],
    values: [
      { id: 'build', title: 'Build or it did not happen', text: 'Understanding is not the deliverable. Something that runs is.' },
      { id: 'honest', title: 'Honest about tools', text: 'AI is powerful and it is not magic. We teach both halves of that sentence.' },
      { id: 'finish', title: 'Finishing is the skill', text: 'Starting is easy and common. We are interested in what you completed.' },
      { id: 'local', title: 'Built from here', text: 'Rwandan talent, global standards, no apology for either.' },
    ],
    team: [
      {
        id: 'bahizi_11',
        handle: '@bahizi_11',
        role: 'CEO & Chief of Revenue',
        focus: 'Organisational leadership · Revenue · Partnerships',
        text: 'Leads the organisation and its commercial direction — growth, partnerships and the business decisions that keep the work sustainable.',
        order: 1,
      },
      {
        id: 'aba101k',
        handle: '@aba101k',
        role: 'Vision Director & Chief of Marketing and Content Creation',
        focus: 'Vision · Creative direction · Marketing · Storytelling',
        text: 'Sets the direction and the voice — brand, content, and how Call of Codes is understood by the people it is built for.',
        order: 2,
      },
      {
        id: 'comscat',
        handle: '@comscat',
        role: 'COO & CTO',
        focus: 'Operations · Technical direction · Engineering systems',
        text: 'Runs operations and engineering — technology strategy, the systems the team builds on, and execution.',
        order: 3,
      },
      {
        id: 'kizkevin',
        handle: '@kizkevin',
        role: 'Head of Junior Talent & Alumni',
        focus: 'Alumni · Draftees · Junior developer community',
        text: 'Commands the talent side of the ecosystem: alumni, draftees and junior developers — who is coming through, who is ready, and where they go next.',
        order: 4,
      },
    ],
  },

  /* ── FAQs ─────────────────────────────────────────────────────────────── */
  faqs: [
    {
      id: 'requirements',
      q: 'Do I need to know how to code already?',
      a: 'No. Year 4 Frontend Foundations starts from nothing. If you already code, we will place you where you actually are rather than where your year says you should be.',
    },
    {
      id: 'online',
      q: 'Can I join from outside Kigali?',
      a: 'Yes. Programmes run on-site and online. Mentoring and the University Project Lab are fully remote-capable.',
    },
    {
      id: 'certificate',
      q: 'Do I get a certificate?',
      a: 'Selected programmes issue one when the published completion criteria are met. It is signed, stamped, and carries an embedded QR code so anyone can scan it and confirm the record is genuine. The project you finish still tends to matter more in a room than the certificate does.',
    },
    {
      id: 'certificate-cost',
      q: 'Does the certificate cost anything?',
      a: 'It may. Issuing, signing and verified reissue can carry a fee, and it is charged after the training, internship or course — never up front. Whether one applies depends on the programme, and the team confirms it with you in writing before anything is issued.',
    },
    {
      id: 'ai',
      q: 'Will I just be taught to prompt AI?',
      a: 'No. You will be taught to build, and to use AI inside that work where it is genuinely faster. If you cannot read what the tool produced, you cannot ship it — that is the standard.',
    },
    {
      id: 'internship',
      q: 'Is the internship officially recognised?',
      a: 'Yes. We handle internship signing and stamping and receive school supervision visits.',
    },
    {
      id: 'jobs',
      q: 'Will you find me a job?',
      a: 'We do not promise employment. We build the skills, the portfolio and the visibility — and the Arena connects finished work to real opportunities.',
    },
  ],

  /* ── Form option lists (shared by the apply form and admin filters) ───── */
  options: {
    educationLevels: [
      'Secondary — Year 4',
      'Secondary — Year 5',
      'Secondary — Year 6',
      'University student',
      'Graduate',
      'Working professional',
      'Other',
    ],
    experience: [
      'Complete beginner',
      'I have written some code',
      'I can build small projects',
      'I build regularly',
      'Professional experience',
    ],
    projectStatus: [
      'No project yet',
      'I have an idea',
      'Planning stage',
      'Building — going well',
      'Building — stuck',
      'Almost finished',
    ],
    contactTopics: ['General enquiry', 'Consulting', 'Mentoring', 'Training for a team', 'Partnership', 'Press'],
  },
}

/** Deep-merge stored CMS content over the defaults, so a partial save never
 *  blanks a section and a new default appears without a migration. */
export function mergeContent(stored) {
  return merge(defaults, stored)
}

function merge(base, patch) {
  if (patch === undefined || patch === null) return base
  if (Array.isArray(base) || Array.isArray(patch)) return patch
  if (typeof base !== 'object' || typeof patch !== 'object') return patch
  const out = { ...base }
  for (const key of Object.keys(patch)) out[key] = merge(base[key], patch[key])
  return out
}
