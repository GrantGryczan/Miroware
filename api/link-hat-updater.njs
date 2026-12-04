async function maybeConvert(inputLink) {
  let link;
  try {
    link = new URL(inputLink);
  } catch {
    return inputLink;
  }

  const sub = link.hostname.slice(0, -".linkh.at".length);
  const val = link.pathname.slice(1) + link.search;

  if (sub === "" && val.startsWith("redirect?")) {
    return inputLink;
  }

  const urls = await users
    .findOne({ concats: { $elemMatch: { sub, val } } })
    .then((user) =>
      user
        ? user.concats.find((item) => item.sub === sub && item.val === val).urls
        : [],
    );

  const weightsByLocation = new Map();
  for (const locationString of urls) {
    let normalizedUrl;
    try {
      normalizedUrl = new URL(locationString).href;
    } catch {
      continue;
    }

    let weight = weightsByLocation.get(normalizedUrl) ?? 0;
    weight++;
    weightsByLocation.set(normalizedUrl, weight);
  }

  if (weightsByLocation.size === 1) {
    return weightsByLocation.keys().next().value;
  }

  if (weightsByLocation.size === 0) {
    return inputLink;
  }

  const outputUrl = new URL("https://linkh.at/redirect?");

  for (const [url, weight] of weightsByLocation) {
    if (!outputUrl.endsWith("?")) {
      outputUrl += "&";
    }

    const compressedUrl = url.replace(/[^\/]*\/\//, "");
    outputUrl.searchParams.set(compressedUrl, weight.toString());
  }

  outputUrl.search = outputUrl.search
    .replaceAll("%2F", "/")
    .replaceAll("%3F", "?")
    .replace(/=1(?=&|$)/g, "");

  return outputUrl.href;
}

const output = (
  await Promise.all(
    String(this.req.body.input || "")
      .split("\n")
      .map(maybeConvert),
  )
).join("\n");
this.value = { output };
this.done();
