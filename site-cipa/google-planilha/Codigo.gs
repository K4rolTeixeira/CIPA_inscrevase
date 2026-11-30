// Recebe as inscrições do site e grava na planilha do Google.
function doPost(e) {
  const trava = LockService.getScriptLock();
  try {
    trava.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    const campos = ["nome", "email", "telefone", "setor", "funcao"];
    if (campos.some(function (c) { return !String(d[c] || "").trim(); })) {
      return responder({ ok: false, erro: "Campos obrigatórios" });
    }

    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const aba = planilha.getSheetByName("Inscrições") || planilha.insertSheet("Inscrições");
    if (aba.getLastRow() === 0) {
      aba.appendRow(["Data/Hora", "Nome", "E-mail", "WhatsApp", "Setor", "Função"]);
    }

    const email = String(d.email).trim().toLowerCase();
    const repetido = aba.getDataRange().getValues().some(function (linha) {
      return String(linha[2]).toLowerCase() === email;
    });
    if (repetido) return responder({ ok: true, repetido: true });

    // O apóstrofo impede que o texto digitado seja lido como fórmula.
    const linha = campos.map(function (c) {
      return "'" + String(c === "email" ? email : d[c]).trim().slice(0, 120);
    });
    aba.appendRow([new Date()].concat(linha));
    return responder({ ok: true });
  } catch (erro) {
    return responder({ ok: false, erro: String(erro) });
  } finally {
    trava.releaseLock();
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
