import {
  Header, Hero, Ticker, Statement, Features, Compare, Calculator, Demo,
  Security, Process, Pricing, Faq, Final, Footer, ChatLauncher,
} from '../components/Sections';
import LandingEffects from '../components/LandingEffects';
import NicheSwitcher from '../components/NicheSwitcher';

export default function Page() {
  return (
    <>
      <div id="bar" />
      <Header />
      <main>
        <Hero />
        <Ticker />
        <Statement />
        <Features />
        <Compare />
        <Calculator />
        <Demo />
        <Security />
        <Process />
        <Pricing />
        <Faq />
        <Final />
      </main>
      <Footer />
      <ChatLauncher />
      <NicheSwitcher />
      <LandingEffects />
    </>
  );
}
