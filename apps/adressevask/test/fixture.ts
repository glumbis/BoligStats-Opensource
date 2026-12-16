import { Register, type Address } from "../src/register.js";

let id = 1000;

/** A made-up address in the shape of Kartverket's register (the names are real places, the rows are not copies). */
export function addr(p: Partial<Address>): Address {
  return {
    adresseId: String(id++),
    adressetype: "vegadresse",
    adressetekst: `${p.adressenavn} ${p.nummer}${p.bokstav ?? ""}`,
    adressetilleggsnavn: "",
    adressenavn: "",
    nummer: "",
    bokstav: "",
    postnummer: "2609",
    poststed: "LILLEHAMMER",
    kommunenummer: "3405",
    kommunenavn: "LILLEHAMMER",
    gardsnummer: "62",
    bruksnummer: "26",
    festenummer: "",
    undernummer: "",
    lat: 61.1,
    lon: 10.4,
    ...p,
  };
}

const OSLO = { postnummer: "0155", poststed: "OSLO", kommunenummer: "0301", kommunenavn: "OSLO", lat: 59.9, lon: 10.7 };

export const ADDRESSES: Address[] = [
  addr({ adressenavn: "Storgata", nummer: "1" }),
  addr({ adressenavn: "Storgata", nummer: "1", ...OSLO }),
  addr({ adressenavn: "Storgata", nummer: "3", bokstav: "A" }),
  addr({ adressenavn: "Storgata", nummer: "3", bokstav: "B" }),
  addr({ adressenavn: "Storgata", nummer: "5" }),
  addr({ adressenavn: "Storgata", nummer: "9", postnummer: "2615" }),
  addr({ adressenavn: "Storgata", nummer: "7", ...OSLO }),
  // Two different streets with the same name in one municipality.
  addr({ adressenavn: "Kirkevegen", nummer: "10", postnummer: "2615" }),
  addr({ adressenavn: "Kirkevegen", nummer: "10", postnummer: "2625", poststed: "FÅBERG" }),
  addr({
    adressenavn: "Mesnaelva", nummer: "120", adressetilleggsnavn: "Dompenhytta",
    adressetekst: "Dompenhytta, Mesnaelva 120", postnummer: "2618",
  }),
  addr({
    adressetype: "matrikkeladresse", adressenavn: "", nummer: "", adressetekst: "182/4",
    gardsnummer: "182", bruksnummer: "4", postnummer: "2618",
  }),
  addr({ adressenavn: "Thorvald Meyers gate", nummer: "10", ...OSLO, postnummer: "0555" }),
  addr({ adressenavn: "Haakon VIIs gate", nummer: "1", ...OSLO, postnummer: "0161" }),
];

export const register = () => new Register(ADDRESSES);
