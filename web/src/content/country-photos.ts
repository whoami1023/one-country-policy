import credits from "../assets/countries/credits.json";
import ao from "../assets/countries/ao.jpg";
import cd from "../assets/countries/cd.jpg";
import et from "../assets/countries/et.jpg";
import gn from "../assets/countries/gn.jpg";
import ke from "../assets/countries/ke.jpg";
import ne from "../assets/countries/ne.jpg";
import ng from "../assets/countries/ng.jpg";
import sz from "../assets/countries/sz.jpg";
import tz from "../assets/countries/tz.jpg";
import za from "../assets/countries/za.jpg";
import zm from "../assets/countries/zm.jpg";
import zw from "../assets/countries/zw.jpg";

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

const sources: Record<string, string> = {
  NG: ng,
  GN: gn,
  NE: ne,
  ET: et,
  SZ: sz,
  ZA: za,
  CD: cd,
  ZW: zw,
  KE: ke,
  ZM: zm,
  TZ: tz,
  AO: ao,
};

const positions: Record<string, string> = {
  NG: "50% 58%",
  GN: "50% 45%",
  NE: "50% 45%",
  ET: "50% 45%",
  SZ: "50% 45%",
  ZA: "50% 25%",
  CD: "50% 50%",
  ZW: "50% 45%",
  KE: "50% 42%",
  ZM: "50% 50%",
  TZ: "50% 30%",
  AO: "50% 45%",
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
