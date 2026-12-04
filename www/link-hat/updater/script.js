"use strict";
const input = document.body.querySelector("#input");
const convert = document.body.querySelector("#convert");
const output = document.body.querySelector("#output");
output.addEventListener("focus", output.select.bind(output));
const update = () => {
  Miro.request("POST", "/link-hat-updater", {}, { input: input.value }).then(
    Miro.response((xhr) => {
      output.value = xhr.response.output;
    }),
  );
};
convert.addEventListener("click", update);
