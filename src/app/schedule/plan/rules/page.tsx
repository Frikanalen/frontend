import { getUserOrNull } from "@/app/getUserOrNull";
import { getCookiesFromRequest } from "@/lib/getCookiesFromRequest";
import type { Metadata } from "next";
import { PlanNav } from "../PlanNav";

// Per-visitor: rendered on request, without a static shell of its own.
export const instant = false;

export const metadata: Metadata = {
  title: "Slik virker sendetid",
  description: "Hvordan organisasjoner får sendetid på Frikanalen og setter opp hva som sendes.",
};

export default async function Page() {
  // Members read this too; only staff get the tabs to their other tools.
  const user = await getUserOrNull(await getCookiesFromRequest());
  return (
    <main className="w-full max-w-3xl grow px-4 pb-10">
      {user?.isStaff ? (
        <div className="mt-10">
          <PlanNav />
        </div>
      ) : null}
      <article className="prose mt-10 max-w-none bg-background p-6 sm:p-8 dark:prose-invert">
        <h1>Slik virker sendetid</h1>

        <p>
          Frikanalen gir medlemsorganisasjoner <strong>sendetid</strong>: et tidsrom på kanalen som
          tilhører én organisasjon. Organisasjonen bestemmer hva som sendes i sin sendetid ved å
          sette opp en liste med videoer. Sendeplanen lages av disse listene; ingen andre kan legge
          noe inn i deres sendetid.
        </p>

        <h2>Hvor kommer sendetiden fra?</h2>
        <p>Det er to måter å få sendetid på:</p>
        <ul>
          <li>
            <strong>Automatisk, fra en fast sendeflate</strong>, for eksempel hver torsdag kl.
            19.00. Organisasjonen får sendetid for hver dag flaten gjelder, uten å måtte be om det.
            Sendetiden for en uke opprettes natt til mandag to uker før.
          </li>
          <li>
            <strong>Enkeltvis, etter avtale.</strong> Frikanalen kan gi sendetid én gang, for
            eksempel til en direktesending.
          </li>
        </ul>

        <h2>Be om sendetid</h2>
        <p>
          Under <em>Sendetid</em> velger dere <em>Be om mer sendetid</em>. Der ser dere uken med de
          faste sendeflatene som allerede er tatt, og kan be om en fast sendeflate hver uke eller
          sendetid én gang. Frikanalen svarer på samme side.
        </p>

        <h2>Hvem kan sette opp en liste?</h2>
        <ul>
          <li>Du må være innlogget, og identiteten din må være bekreftet av Frikanalen.</li>
          <li>Du må være medlem eller redaktør i organisasjonen som har sendetiden.</li>
          <li>
            Listen kan inneholde videoer fra hvilken som helst organisasjon. Den som eier videoen,
            er fortsatt ansvarlig redaktør for den.
          </li>
          <li>Videoene må samlet få plass i sendetiden. Det som er igjen, viser grafikk.</li>
        </ul>

        <h2>Når listen låses</h2>
        <p>
          Ved midnatt natt til mandag, uken før sending, låses planen for hele uken. Frem til da kan
          dere endre listen så ofte dere vil. Deretter lages sendeplanen av den. Slik vet seere og
          programoversikter hva som sendes, en uke i forveien.
        </p>
        <p>
          Trenger dere å endre noe etter at listen er låst, for eksempel rundt en direktesending,
          kan dere be om det fra den låste sendetiden. Godkjenner Frikanalen det, kan listen endres
          helt frem til sending.
        </p>

        <h2>Automatisk fylling</h2>
        <p>
          Sendetid fra en fast sendeflate fyller seg selv: først det nyeste som ikke har vært sendt,
          deretter arkivet, det som er sendt minst først. Organisasjonen kan la en sendeflate følge
          en av seriene sine. Gjør dere ingenting, blir sendetiden likevel fylt, og nye opplastinger
          kommer med helt til listen låses. Det som står i listen da, er det som sendes. Videoer
          dere velger selv, blir stående først, og resten fylles rundt dem. Slå av{" "}
          <em>Fyll resten av tiden automatisk</em> for å sende bare det dere selv har satt opp.
        </p>

        <h2>Video som ikke er ferdig</h2>
        <p>
          Blir ikke filen ferdig før listen låses, kan dere opprette videoen først, med tittel og
          lengde fylt inn for hånd, og sette den på listen. Filen kan lastes opp senere. Er den ikke
          kommet når sendingen starter, vises en melding om at programmet ikke er tilgjengelig.
        </p>

        <h2>Tid uten program</h2>
        <p>
          Sendetid som ikke er fylt når listen låses, også tid som blir igjen etter siste video, går
          tapt for organisasjonen. Den kan da omdisponeres av Frikanalen. Blir den stående tom,
          viser kanalen grafikk.
        </p>

        <p>
          Åpne <em>Studio</em> øverst på siden og velg <em>Sendetid</em>.
        </p>
      </article>
    </main>
  );
}
