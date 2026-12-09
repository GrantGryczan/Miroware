async function maybeConvert(inputLink) {
  let link;
  try {
    link = new URL(inputLink);
  } catch {
    return inputLink;
  }

  const sub = link.hostname.slice(0, -".linkh.at".length);
  const val = inputLink.slice(inputLink.indexOf("/", "https://".length) + 1);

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
  let firstValidUrlString = inputLink;

  for (const urlString of urls) {
    let normalizedUrl;
    try {
      normalizedUrl = new URL(urlString).href;
      firstValidUrlString = urlString;
    } catch {
      continue;
    }

    const location = normalizedUrl.href.replace(/[^\/]*\/\//, "");

    let weight = weightsByLocation.get(location) ?? 0;
    weight++;
    weightsByLocation.set(location, weight);
  }

  if (weightsByLocation.size === 1) {
    return firstValidUrlString;
  }

  if (weightsByLocation.size === 0) {
    return inputLink;
  }

  const sortedLocations = [...weightsByLocation.keys()].sort();
  const commonPrefixLengths = [];

  for (let i = 1; i < sortedLocations.length; i++) {
    const previousLocation = sortedLocations[i - 1];
    const location = sortedLocations[i];

    const commonLength = getCommonPrefixLength(previousLocation, location);
    commonPrefixLengths.push(commonLength);
  }

  const prefixLengths = [0];

  // - `1+` is 2 characters so isn't worth replacing 1.
  // - `2+` is 2 characters and harms readability so typically isn't worth
  //   replacing 2.
  const MIN_NONZERO_PREFIX_LENGTH = 3;

  for (let i = 0; i < commonPrefixLengths.length; i++) {
    const commonLength = commonPrefixLengths[i];

    if (commonLength < MIN_NONZERO_PREFIX_LENGTH) {
      prefixLengths.push(0);
      continue;
    }

    const previousPrefixLength = prefixLengths[i];
    if (previousPrefixLength) {
      // There exists a previous prefix to consider inheriting as `+`.

      const prefixLengthAbovePrevious = commonLength - previousPrefixLength;
      if (prefixLengthAbovePrevious >= 0) {
        // The previous prefix isn't too large to inherit.

        const commonLengthDigits = commonLength.toString().length;
        if (commonLengthDigits >= prefixLengthAbovePrevious) {
          // Replacing N extra characters with at least N digits before the `+`
          // is pointless.
          prefixLengths.push(previousPrefixLength);
          continue;
        }
      }
    }

    const nextCommonLength = commonPrefixLengths[i + 1];
    if (nextCommonLength && nextCommonLength >= MIN_NONZERO_PREFIX_LENGTH) {
      // There exists a next prefix to consider letting inherit this one as `+`.

      const prefixLengthAboveNext = commonLength - nextCommonLength;
      if (prefixLengthAboveNext >= 0) {
        // This prefix can exclude more characters to let the next prefix
        // inherit this one and possibly save characters.

        const commonLengthDigits = commonLength.toString().length;
        const charactersInheritingSaves =
          commonLengthDigits - prefixLengthAboveNext;

        if (charactersInheritingSaves >= 0) {
          // Letting the next prefix inherit this one either saves characters or
          // improves readability by shortening prefix codes.
          prefixLengths.push(nextCommonLength);
          continue;
        }
      }
    }

    prefixLengths.push(commonLength);
  }

  const outputUrl = new URL("https://linkh.at/redirect?");

  for (let i = 0; i < sortedLocations.length; i++) {
    const location = sortedLocations[i];
    const weight = weightsByLocation.get(location);

    const prefixLength = prefixLengths[i];
    const prefixCode = prefixLength
      ? // Note: ` ` gets encoded into `+`.
        (prefixLength === prefixLengths[i - 1] ? "" : prefixLength) + " "
      : "";
    const compressedLocation = prefixCode + location.slice(prefixLength);

    // `encodeURIComponent` isn't used because `URLSearchParams` percent-encodes
    // more characters for interoperability.
    outputUrl.searchParams.append(compressedLocation, weight.toString());
  }

  outputUrl.search = outputUrl.search
    // Leaving these characters decoded saves characters towards the URL size
    // limit and improves readability without harming interoperability.
    .replaceAll("%2F", "/")
    .replaceAll("%3F", "?")
    // Omit default weight values.
    .replace(/=1(?=&|$)/g, "");

  return outputUrl.href;
}

function getCommonPrefixLength(a, b) {
  let minLength = Math.min(a.length, b.length);

  for (let i = 0; i < minLength; i++) {
    if (a[i] !== b[i]) {
      return i;
    }
  }

  return minLength;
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
