let busy = false;

async function savePdf(tab) {
  if (busy) return;
  busy = true;
  const target = { tabId: tab.id };
  let attached = false;
  const badge = (text) => chrome.action.setBadgeText({ tabId: tab.id, text });
  try {
    await badge("...");
    // Measure the window before anything changes, so the PDF keeps the on-screen layout.
    const [{ result: width }] = await chrome.scripting.executeScript({ target, func: () => window.innerWidth });
    await chrome.scripting.executeScript({ target, files: ["content.js"] });
    await chrome.debugger.attach(target, "1.3");
    attached = true;
    await chrome.debugger.sendCommand(target, "Emulation.setEmulatedMedia", { media: "screen" });
    const inches = width / 96; // paper as wide as the window
    const { data } = await chrome.debugger.sendCommand(target, "Page.printToPDF", {
      printBackground: true,
      paperWidth: inches,
      paperHeight: inches * 1.414,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
    });
    const name = (tab.title || "page").replace(/[^\p{L}\p{N} ._-]+/gu, " ").trim().slice(0, 80) || "page";
    await chrome.downloads.download({
      url: "data:application/pdf;base64," + data,
      filename: name.replace(/^\.+/, "") + ".pdf",
    });
    await badge("");
  } catch (err) {
    console.error(err);
    await badge("ERR");
    await chrome.action.setTitle({ tabId: tab.id, title: "Failed: " + err.message });
  } finally {
    if (attached) await chrome.debugger.detach(target).catch(() => {});
    await chrome.scripting
      .executeScript({ target, func: () => window.__scrollPdfRestore?.() })
      .catch(() => {});
    busy = false;
  }
}

chrome.action.onClicked.addListener(savePdf);
