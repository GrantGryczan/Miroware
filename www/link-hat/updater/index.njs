this.title = "Link Hat Updater";
this.description = "Update your Link Hat URLs to use the new format.";
this.showAds = true;
this.value = (await load("load/head", this)).value;
this.value += html`
		<link rel="stylesheet" href="style.css">`;
this.value += (await load("load/body", this)).value;
this.value += (await load("load/pagehead", this)).value;
this.value += html`
				<p>Paste a list of linkh.at URLs, one on each line, and they will be updated to the new format.</p>
				<div class="mdc-text-field mdc-text-field--textarea mdc-text-field--fullwidth">
					<textarea id="input" class="mdc-text-field__input" rows="8"></textarea>
					<label class="mdc-floating-label" for="input">Input</label>
				</div><br>
				<button id="convert" type="button" class="mdc-button mdc-button--raised mdc-ripple">Convert</button><br><br>
				<div class="mdc-text-field mdc-text-field--textarea mdc-text-field--fullwidth">
					<textarea id="output" class="mdc-text-field__input" rows="8" readonly></textarea>
					<label class="mdc-floating-label alwaysFloat" for="output">Output</label>
				</div>`;
this.value += (await load("load/pagefoot", this)).value;
this.value += (await load("load/belt", this)).value;
this.value += html`
		<script src="script.js?cb=1"></script>`;
this.value += (await load("load/foot", this)).value;
this.done();
