document.querySelectorAll("[data-config]").forEach((el) => {
  el.textContent = CONFIG[el.dataset.config];
});

const form = document.getElementById("formulario");
const retorno = document.getElementById("retorno");
const botao = form.querySelector("button[type=submit]");
const campos = ["nome", "email", "telefone", "setor", "funcao", "aceite"];

// Máscara do telefone: (00) 00000-0000
form.telefone.addEventListener("input", () => {
  const n = form.telefone.value.replace(/\D/g, "").slice(0, 11);
  let v = n;
  if (n.length > 2) v = `(${n.slice(0, 2)}) ${n.slice(2)}`;
  if (n.length > 6) {
    const corte = n.length === 11 ? 7 : 6;
    v = `(${n.slice(0, 2)}) ${n.slice(2, corte)}-${n.slice(corte)}`;
  }
  form.telefone.value = v;
});

function mensagemDeErro(nome) {
  const campo = form.elements[nome];
  const valor = campo.value.trim();
  if (nome === "aceite") return campo.checked ? "" : "Marque a autorização para continuar.";
  if (!valor) return "Preencha este campo.";
  if (nome === "nome" && valor.split(/\s+/).length < 2) return "Informe nome e sobrenome.";
  if (nome === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) return "E-mail inválido.";
  if (nome === "telefone" && valor.replace(/\D/g, "").length < 10) return "Informe o DDD e o número.";
  return "";
}

function validar(nome) {
  const erro = mensagemDeErro(nome);
  document.getElementById("erro-" + nome).textContent = erro;
  form.elements[nome].setAttribute("aria-invalid", erro ? "true" : "false");
  return !erro;
}

campos.forEach((nome) => {
  form.elements[nome].addEventListener("change", () => validar(nome));
});

function avisar(tipo, texto) {
  retorno.className = "retorno " + tipo;
  retorno.textContent = texto;
  retorno.hidden = false;
}

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  retorno.hidden = true;

  const invalidos = campos.filter((nome) => !validar(nome));
  if (invalidos.length) {
    form.elements[invalidos[0]].focus();
    return;
  }

  const dados = {};
  ["nome", "email", "telefone", "setor", "funcao"].forEach((n) => {
    dados[n] = form.elements[n].value.trim();
  });

  if (CONFIG.urlPlanilha) {
    botao.disabled = true;
    botao.textContent = "Enviando...";
    try {
      const resposta = await fetch(CONFIG.urlPlanilha, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(dados)
      });
      const json = await resposta.json();
      if (!json.ok) throw new Error(json.erro);
      avisar("sucesso", json.repetido
        ? "Este e-mail já estava inscrito. Nos vemos no treinamento!"
        : "Inscrição confirmada! Nos vemos no treinamento.");
      form.reset();
    } catch (e) {
      avisar("falha", "Não foi possível confirmar o envio. Tente novamente ou avise a organização.");
    } finally {
      botao.disabled = false;
      botao.textContent = "Confirmar inscrição";
    }
  } else if (CONFIG.whatsapp) {
    const texto = `Inscrição - Treinamento CIPA\nNome: ${dados.nome}\nE-mail: ${dados.email}\nWhatsApp: ${dados.telefone}\nSetor: ${dados.setor}\nFunção: ${dados.funcao}`;
    const link = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
    avisar("aviso", "Falta um passo: envie a mensagem no WhatsApp para concluir a inscrição. ");
    const a = document.createElement("a");
    a.href = link;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Abrir WhatsApp";
    retorno.appendChild(a);
  } else {
    avisar("aviso", "Modo de teste: os dados estão corretos, mas a inscrição NÃO foi enviada. O organizador precisa configurar o recebimento.");
  }
});
