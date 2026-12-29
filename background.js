let busy = false;

async function savePdf(tab, paper) {
  if (busy) return "A PDF is already being made.";
  busy = true;
  const target = { tabId: tab.id };
  let attached = false;
  const badge = (text) => chrome.action.setBadgeText({ tabId: tab.id, text });
  try {
    await badge("...");
    // Measure the window before anything changes, so the PDF keeps the on-screen layout.
    const [{ result: width }] = await chrome.scripting.executeScript({ target, func: () => window.innerWidth });
    await chrome.scripting.executeScript({ target, files: ["content.js"] });
    const name = ((tab.title || "page").replace(/[^\p{L}\p{N} ._-]+/gu, " ").trim().slice(0, 80).replace(/^\.+/, "") || "page") + ".pdf";
    const a4 = paper === "a4";
    const size = {
      paperWidth: a4 ? 8.27 : width / 96,
      paperHeight: a4 ? 11.69 : (width / 96) * 1.414,
      marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0,
    };
    if (chrome.debugger) { // Chrome and Edge
      await chrome.debugger.attach(target, "1.3");
      attached = true;
      await chrome.debugger.sendCommand(target, "Emulation.setEmulatedMedia", { media: "screen" });
      const { data } = await chrome.debugger.sendCommand(target, "Page.printToPDF", {
        ...size,
        printBackground: true,
        scale: a4 ? Math.min(1, Math.max(0.1, 793 / width)) : 1,
      });
      await chrome.downloads.download({ url: "data:application/pdf;base64," + data, filename: name });
    } else { // Firefox
      const status = await browser.tabs.saveAsPDF({
        ...size,
        paperSizeUnit: 1,
        showBackgroundColors: true,
        showBackgroundImages: true,
        shrinkToFit: true,
        toFileName: name,
      });
      if (status !== "saved" && status !== "replaced") throw new Error("The PDF was not saved (" + status + ").");
    }
    await badge("");
    return "";
  } catch (err) {
    console.error(err);
    await badge("ERR");
    await chrome.action.setTitle({ tabId: tab.id, title: "Failed: " + err.message });
    return err.message;
  } finally {
    if (attached) await chrome.debugger.detach(target).catch(() => {});
    await chrome.scripting
      .executeScript({ target, func: () => window.__scrollPdfRestore?.() })
      .catch(() => {});
    busy = false;
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  savePdf(msg.tab, msg.paper).then((error) => reply({ error }));
  return true;
});
