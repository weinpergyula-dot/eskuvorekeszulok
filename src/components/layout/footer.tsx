import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";

export async function Footer() {
  /* Az oldalak minden megnyitáskor frissen készülnek (nem gyorsítótárból):
     enélkül a főoldal és a térkép listája 1 perces késéssel frissülne. */
  await connection();

  return (
    <footer className="bg-gray-50 border-t border-gray-200 mt-auto md:flex md:min-h-[163px] md:items-center">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 footer-inner">

        {/* Felső rész középre zárva: logó, szlogen — mobil chat módban
            rejtett. Desktopon fix magasságban, függőlegesen is középen. */}
        <div className="footer-full-content mb-3 flex flex-col items-center gap-1.5 text-center md:mb-4 md:gap-2.5">
          <Image src="/logo.png" alt="Esküvőre Készülök" width={290} height={72} quality={100} className="h-7 w-auto" />
          <p className="text-[15px] leading-snug text-gray-900">
            Találj meg mindent egy helyen a nagy napodra!
          </p>
        </div>

        {/* Chat mode: compact logo (centered) — hidden normally, shown in mobile chat mode */}
        <div className="footer-chat-logo hidden mb-3 justify-center">
          <Image src="/logo.png" alt="Esküvőre Készülök" width={290} height={72} quality={100} className="h-8 w-auto" />
        </div>

        {/* Copyright — always visible, középre zárva, szűk sortávval */}
        <div className="border-t border-gray-200 pt-3 md:pt-4 flex flex-col sm:flex-row sm:justify-center items-center gap-x-4 gap-y-0.5 text-center">
          <p className="text-sm leading-snug text-gray-900">
            © {new Date().getFullYear()} Esküvőre Készülök. Minden jog fenntartva.
          </p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-0.5 text-sm leading-snug text-gray-500">
            <Link href="/privacy" className="hover:text-[#84AAA6] transition-colors">Adatvédelmi tájékoztató</Link>
            <Link href="/terms" className="hover:text-[#84AAA6] transition-colors">ÁSZF</Link>
            <Link href="/cookies" className="hover:text-[#84AAA6] transition-colors">Cookie szabályzat</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
