const searches: Record<string, string> = {
  tz: "Kilimanjaro mountain landscape",
  eg: "Giza pyramids panorama",
  ng: "Zuma Rock Nigeria",
  za: "Table Mountain Cape Town",
  ke: "Mount Kenya landscape",
  dz: "Martyrs Memorial Algiers",
  ma: "Koutoubia Mosque Marrakech",
  gh: "Independence Arch Accra",
};

async function search(term: string) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `filetype:bitmap ${term}`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: "1600",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": "one-country-policy/1.0 (internal research)" },
  });
  const data = (await res.json()) as any;
  const pages = Object.values(data?.query?.pages ?? {}) as any[];
  console.log(`\n=== ${term} ===`);
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const width = info.width ?? 0;
    const height = info.height ?? 0;
    const ratio = width / Math.max(height, 1);
    if (width < 1200 || ratio < 1.2) continue;
    const license = info.extmetadata?.LicenseShortName?.value ?? "?";
    const artist = (info.extmetadata?.Artist?.value ?? "?")
      .replace(/<[^>]+>/g, "")
      .slice(0, 60);
    console.log(
      [
        page.title.replace("File:", "").slice(0, 60),
        `${width}x${height}`,
        `r=${ratio.toFixed(2)}`,
        license,
        artist,
      ].join(" | "),
    );
  }
}

for (const term of Object.values(searches)) {
  await search(term);
}
