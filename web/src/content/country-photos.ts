import credits from "../assets/countries/credits.json";
import dz from "../assets/countries/dz.jpg";
import eg from "../assets/countries/eg.jpg";
import gh from "../assets/countries/gh.jpg";
import ke from "../assets/countries/ke.jpg";
import ma from "../assets/countries/ma.jpg";
import ng from "../assets/countries/ng.jpg";
import tz from "../assets/countries/tz.jpg";
import za from "../assets/countries/za.jpg";

type Credit = {
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
};

export type CountryPhoto = Credit & {
  src: string;
  position: string;
};

const positions: Record<string, string> = {
  TZ: "50% 30%",
  EG: "50% 62%",
  NG: "50% 58%",
  ZA: "50% 25%",
  KE: "50% 42%",
  DZ: "50% 35%",
  MA: "50% 2%",
  GH: "50% 50%",
};

const sources: Record<string, string> = {
  TZ: tz,
  EG: eg,
  NG: ng,
  ZA: za,
  KE: ke,
  DZ: dz,
  MA: ma,
  GH: gh,
};

const creditsByCode = credits as Record<string, Credit>;

export function countryPhoto(code: string): CountryPhoto | null {
  const key = code.toUpperCase();
  const src = sources[key];
  const credit = creditsByCode[key.toLowerCase()];

  if (!src || !credit) return null;
  return {
    src,
    position: positions[key] ?? "50% 50%",
    ...credit,
  };
}
