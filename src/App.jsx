import { lazy, Suspense, useEffect } from 'react'
import { Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Aurora from './components/Aurora'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Chat from './components/Chat'
import Icon from './lib/icons'
import { ContentProvider } from './lib/content'

import Home from './pages/Home'
import About from './pages/About'
import Programs from './pages/Programs'
import ProgramDetail from './pages/ProgramDetail'
import Internship from './pages/Internship'
import Training from './pages/Training'
import Education from './pages/Education'
import Services from './pages/Services'
import ServiceDetail from './pages/ServiceDetail'
import Consulting from './pages/Consulting'
import Mentoring from './pages/Mentoring'
import Career from './pages/Career'
import Roadmap from './pages/Roadmap'
import Contact from './pages/Contact'
import Apply from './pages/Apply'
import Terms from './pages/Terms'
import NotFound from './pages/NotFound'

// The admin is a separate concern with its own chrome and its own weight —
// a visitor reading about programmes should never download the CMS.
const Admin = lazy(() => import('./admin/Admin'))

export default function App() {
  return (
    <ContentProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/programs/:slug" element={<ProgramDetail />} />
          <Route path="/internship" element={<Internship />} />
          <Route path="/training" element={<Training />} />
          <Route path="/education" element={<Education />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/consulting" element={<Consulting />} />
          <Route path="/mentoring" element={<Mentoring />} />
          <Route path="/career" element={<Career />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<Booting />}>
              <Admin />
            </Suspense>
          }
        />
      </Routes>
    </ContentProvider>
  )
}

function SiteLayout() {
  return (
    <>
      <Aurora />
      <Nav />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      {/* Public pages only. The admin has its own chrome, and staff have the
          content itself — an assistant that summarises it would be noise. */}
      <Chat />
    </>
  )
}

function Booting() {
  return (
    <div className="booting">
      <Icon name="Loader2" size={26} className="spin" />
      <span>Loading…</span>
    </div>
  )
}

/**
 * A new page starts at the top — except when the browser is restoring a
 * position (back/forward), which react-router leaves to the browser and we
 * must not fight, and except for in-page anchors.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}
