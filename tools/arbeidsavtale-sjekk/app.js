// Kobler logic.js til siden. Ingen data forlater nettleseren, og ingenting lagres.
import {
  PUNKTER, gjeldendePunkter, vurderAvtale, fristForAvtale, fristOppdatering, forNyeRegler, lagBrev, datoTekst,
} from "./logic.js";

const $ = (id) => document.getElementById(id);
const skjema = $("skjema");
const valgt = (navn) => skjema.querySelector(`input[name="${navn}"]:checked`)?.value;

function idag() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function profil() {
  return { midlertidig: valgt("midlertidig") === "ja", provetid: valgt("provetid"), utleid: valgt("utleid") === "ja" };
}

function el(tag, tekst, klasse) {
  const e = document.createElement(tag);
  if (tekst) e.textContent = tekst;
  if (klasse) e.className = klasse;
  return e;
}

// Sjekklisten bygges én gang; punkter som ikke gjelder skjules og beholder svaret.
for (const p of PUNKTER) {
  const fs = el("fieldset", "", "punkt");
  fs.dataset.id = p.id;
  fs.append(el("legend", `${p.id}) ${p.tittel}`));
  fs.append(el("p", p.forklaring, "hjelp"));
  if (p.henvisning) fs.append(el("p", "Kan vise til lov eller tariffavtale.", "hjelp merke-tekst"));
  const valg = [["ja", "Står i avtalen"], ["nei", "Mangler"]];
  if (p.nar === "hvis-finnes") valg.push(["ikke-aktuelt", "Finnes ikke hos meg"]);
  const rad = el("div", "", "valg-rad");
  for (const [verdi, tekst] of valg) {
    const label = el("label");
    const input = document.createElement("input");
    Object.assign(input, { type: "radio", name: `punkt-${p.id}`, value: verdi });
    label.append(input, ` ${tekst}`);
    rad.append(label);
  }
  fs.append(rad);
  $("punkter").append(fs);
}

function oppdaterSynlighet() {
  const gjelder = new Set(gjeldendePunkter(profil()).map((p) => p.id));
  for (const fs of $("punkter").children) fs.hidden = !gjelder.has(fs.dataset.id);
  $("sjekkliste").hidden = valgt("harAvtale") === "nei";
}
skjema.addEventListener("change", oppdaterSynlighet);
oppdaterSynlighet();

function liste(punkter) {
  const ul = el("ul");
  for (const p of punkter) ul.append(el("li", `${p.id}) ${p.tittel}`));
  return ul;
}

function fristSetning(f) {
  if (f.regel === "eldre-regler") {
    return `Du begynte før 1. juli 2024. Da var fristen etter de eldre reglene én måned, altså rundt ${datoTekst(f.frist)}. `
      + "Fristen er passert, og du har fortsatt krav på en skriftlig avtale.";
  }
  const grunn = f.regel === "samme-dag"
    ? "Jobben varer én måned eller kortere, eller du er leid ut, så avtalen skal foreligge senest samme dag som du begynner"
    : "Jobben varer mer enn én måned, så avtalen skal foreligge snarest mulig og senest sju dager etter at du begynte";
  const nar = f.dagerIgjen < 0
    ? `Fristen var ${datoTekst(f.frist)}, og den gikk ut for ${-f.dagerIgjen} ${-f.dagerIgjen === 1 ? "dag" : "dager"} siden.`
    : f.dagerIgjen === 0 ? `Fristen er i dag, ${datoTekst(f.frist)}.`
      : `Fristen er ${datoTekst(f.frist)}, om ${f.dagerIgjen} ${f.dagerIgjen === 1 ? "dag" : "dager"}.`;
  return `${grunn} (arbeidsmiljøloven § 14-5). ${nar}`;
}

skjema.addEventListener("submit", (e) => {
  e.preventDefault();
  const ut = $("resultat");
  ut.replaceChildren(el("h2", "Resultat"));
  const start = $("start").value;
  const harAvtale = valgt("harAvtale") === "ja";
  const p = profil();
  let brev = "";
  const felles = { sprak: $("sprak").value, start, navn: $("navn").value, arbeidsgiver: $("arbeidsgiver").value };

  if (!harAvtale) {
    const f = fristForAvtale({ start, kort: valgt("varighet") === "kort", utleid: p.utleid, idag: idag() });
    if (f.feil) {
      ut.append(el("p", "Fyll inn startdatoen, så regner verktøyet ut fristen for den skriftlige avtalen.", "advarsel"));
    } else {
      ut.append(el("p", fristSetning(f), f.dagerIgjen < 0 ? "advarsel" : ""));
    }
    ut.append(el("p", "Alle arbeidstakere skal ha en skriftlig arbeidsavtale, og det er arbeidsgiver som skal lage den. E-posten under ber om avtalen."));
    brev = lagBrev({ ...felles, harAvtale: false, frist: f.frist || "" });
  } else {
    const svar = {};
    for (const pk of PUNKTER) svar[pk.id] = valgt(`punkt-${pk.id}`);
    const r = vurderAvtale(svar, p);
    const krav = r.ok.length + r.mangler.length + r.ikkeSjekket.length;
    ut.append(el("p", `${r.ok.length} av ${krav} punkter står i avtalen din. ${r.mangler.length} mangler, ${r.ikkeSjekket.length} er ikke sjekket.`, "oppsummering"));
    if (r.mangler.length) { ut.append(el("h3", "Mangler")); ut.append(liste(r.mangler)); }
    if (r.ikkeSjekket.length) { ut.append(el("h3", "Ikke sjekket ennå")); ut.append(liste(r.ikkeSjekket)); }
    if (r.ikkeAktuelt.length) { ut.append(el("h3", "Finnes ikke hos deg")); ut.append(liste(r.ikkeAktuelt)); }
    if (!r.mangler.length && !r.ikkeSjekket.length) {
      ut.append(el("p", "Avtalen har alle punktene loven krever. Verktøyet har ikke sjekket om innholdet er lovlig, for eksempel lengden på prøvetiden eller oppsigelsesfristen.", "ok-tekst"));
    }
    if (r.merknader.includes("midlertidig-uklart")) {
      ut.append(el("p", "Står det ikke i avtalen at jobben er midlertidig, skal det legges til grunn at du er fast ansatt, hvis ikke arbeidsgiver gjør noe annet «overveiende sannsynlig», som loven sier (§ 14-6 tredje ledd). Mangler bare varigheten eller grunnlaget, kan du be om at det kommer inn i avtalen."));
    }
    if (r.merknader.includes("omfang-uklart")) {
      ut.append(el("p", "Står det ikke hvor mye du skal jobbe, er det din påstand om stillingens omfang som legges til grunn hvis ikke arbeidsgiver gjør noe annet «overveiende sannsynlig», som loven sier (§ 14-6 fjerde ledd)."));
    }
    if (r.merknader.includes("henvisning-holder")) {
      ut.append(el("p", "For noen av punktene som mangler holder det at avtalen viser til loven, en forskrift eller tariffavtalen. Se etter slike henvisninger før du sender e-posten."));
    }
    let oppdateringsfrist = "";
    if (r.mangler.length && forNyeRegler(start)) {
      oppdateringsfrist = fristOppdatering(idag());
      ut.append(el("p", "Du begynte før 1. juli 2024. Da trenger ikke avtalen å følge de nye kravene av seg selv, men ber du om det, skal arbeidsgiver oppdatere den senest to måneder etter at forespørselen er mottatt. "
        + `Sender du e-posten i dag, er fristen ${datoTekst(oppdateringsfrist)}.`));
    } else if (r.mangler.length && !start) {
      ut.append(el("p", "Fyll inn startdatoen hvis du begynte før 1. juli 2024. Da gjelder en egen overgangsregel, og e-posten tar den med."));
    }
    brev = lagBrev({ ...felles, harAvtale: true, mangler: r.mangler, oppdateringsfrist });
  }

  $("brev").value = brev;
  $("brev-utskrift").textContent = brev;
  $("kopier-status").textContent = "";
  $("brev-del").hidden = !brev;
});

$("kopier").addEventListener("click", async () => {
  const tekst = $("brev").value;
  try {
    await navigator.clipboard.writeText(tekst);
    $("kopier-status").textContent = "Teksten er kopiert.";
  } catch {
    $("brev").select();
    $("kopier-status").textContent = "Kunne ikke kopiere automatisk. Teksten er markert, så du kan kopiere den selv.";
  }
});

$("skriv-ut").addEventListener("click", () => window.print());
