/* =========================================================
   Árvore de Natal Interativa — lógica da cena (JavaScript)
   Tudo roda no navegador do visitante, sem servidor.
   ========================================================= */
(function () {
  "use strict";

  // ---------------------------------------------------------------------
  // Configurações recebidas do Python (alvo da contagem, mensagens...)
  // ---------------------------------------------------------------------
  var CONFIG = window.CONFIG || {};
  var NS_SVG = "http://www.w3.org/2000/svg";

  // Cores que as luzes do pisca-pisca percorrem
  var CORES_LUZES = ["#ff3b4e", "#ffd45e", "#4fc3ff", "#7dff8a", "#ff7ad9", "#ffffff"];

  // Camadas (andares) do pinheiro: topo, base e metade da largura, em unidades do SVG
  var CAMADAS = [
    { topo: 60,  base: 170, meia: 80 },
    { topo: 120, base: 262, meia: 115 },
    { topo: 190, base: 362, meia: 150 }
  ];

  // Bolas de Natal: posição (x, y), raio e cor
  var BOLAS = [
    { x: 200, y: 112, r: 6.5, cor: "#e63946" },
    { x: 168, y: 150, r: 7,   cor: "#ffd45e" },
    { x: 236, y: 152, r: 7,   cor: "#4fa3ff" },
    { x: 150, y: 232, r: 8,   cor: "#e63946" },
    { x: 205, y: 205, r: 7,   cor: "#d98cff" },
    { x: 252, y: 236, r: 8,   cor: "#ffd45e" },
    { x: 120, y: 296, r: 9,   cor: "#ffd45e" },
    { x: 200, y: 288, r: 9,   cor: "#e63946" },
    { x: 276, y: 298, r: 9,   cor: "#4fa3ff" },
    { x: 160, y: 335, r: 8,   cor: "#d98cff" },
    { x: 240, y: 338, r: 8,   cor: "#ff8a3d" }
  ];

  // Presentes: x, y, largura, altura, cor da caixa e cor da fita
  var PRESENTES = [
    { x: 60,  y: 426, w: 34, h: 26, caixa: "#8e44ad", fita: "#f8fbff" },
    { x: 98,  y: 404, w: 54, h: 46, caixa: "#d62839", fita: "#ffd45e" },
    { x: 154, y: 428, w: 40, h: 28, caixa: "#2a6fdb", fita: "#ffd45e" },
    { x: 220, y: 424, w: 46, h: 32, caixa: "#ffd45e", fita: "#e63946" },
    { x: 272, y: 398, w: 58, h: 52, caixa: "#1f9d55", fita: "#f8fbff" },
    { x: 322, y: 428, w: 32, h: 26, caixa: "#e67e22", fita: "#ffd45e" }
  ];

  // Estado atual dos botões
  var estado = { neveLigada: true, luzesLigadas: true, mensagemAberta: false };

  // ---------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------

  /** Cria um elemento SVG com atributos e o adiciona ao "pai" (se informado). */
  function criarSvg(tag, atributos, pai) {
    var elemento = document.createElementNS(NS_SVG, tag);
    for (var nome in atributos) {
      if (Object.prototype.hasOwnProperty.call(atributos, nome)) {
        elemento.setAttribute(nome, atributos[nome]);
      }
    }
    if (pai) { pai.appendChild(elemento); }
    return elemento;
  }

  /** Executa uma etapa de inicialização sem deixar um erro derrubar as demais. */
  function executarComSeguranca(nomeEtapa, funcao) {
    try {
      funcao();
    } catch (erro) {
      if (window.console) { console.error("Erro em '" + nomeEtapa + "':", erro); }
    }
  }

  function limitar(valor, minimo, maximo) {
    return Math.min(maximo, Math.max(minimo, valor));
  }

  var prefereMenosMovimento =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------------
  // Estrelas cintilantes do fundo
  // ---------------------------------------------------------------------
  function criarEstrelasDeFundo() {
    var recipiente = document.getElementById("estrelas-fundo");
    var fragmento = document.createDocumentFragment();
    var quantidade = 90;

    for (var i = 0; i < quantidade; i++) {
      var estrela = document.createElement("span");
      var tamanho = 1 + Math.random() * 2;
      estrela.className = "estrela-fundo";
      estrela.style.left = (Math.random() * 100).toFixed(2) + "%";
      estrela.style.top = (Math.random() * 78).toFixed(2) + "%";
      estrela.style.width = tamanho.toFixed(1) + "px";
      estrela.style.height = tamanho.toFixed(1) + "px";
      estrela.style.setProperty("--duracao", (2.5 + Math.random() * 4).toFixed(1) + "s");
      estrela.style.setProperty("--atraso", (-Math.random() * 6).toFixed(1) + "s");
      fragmento.appendChild(estrela);
    }
    recipiente.appendChild(fragmento);
  }

  // ---------------------------------------------------------------------
  // Desenho da árvore
  // ---------------------------------------------------------------------

  /** Monta o contorno de uma camada do pinheiro (triângulo com barra ondulada). */
  function montarCaminhoCamada(camada, ondas) {
    var largura = (2 * camada.meia) / ondas;
    var caminho = "M200 " + camada.topo + " L" + (200 + camada.meia) + " " + camada.base;
    for (var i = 0; i < ondas; i++) {
      var xControle = 200 + camada.meia - largura * (i + 0.5);
      var xFinal = 200 + camada.meia - largura * (i + 1);
      caminho += " Q" + xControle.toFixed(1) + " " + (camada.base + 17) + " " + xFinal.toFixed(1) + " " + camada.base;
    }
    return caminho + " Z";
  }

  /** Desenha as três camadas verdes, com galhos e neve nas pontas. */
  function desenharCamadas() {
    var grupo = document.getElementById("g-camadas");
    // Da camada mais baixa para a mais alta, para as de cima ficarem por cima
    for (var i = CAMADAS.length - 1; i >= 0; i--) {
      var camada = CAMADAS[i];
      var ondas = Math.round(camada.meia / 20);

      criarSvg("path", {
        d: montarCaminhoCamada(camada, ondas),
        fill: "url(#grad-verde)",
        stroke: "#0b5a30",
        "stroke-width": 1.5,
        "stroke-linejoin": "round"
      }, grupo);

      // Galhos: traços escuros que dão volume ao pinheiro
      var largura = (2 * camada.meia) / ondas;
      var galhos = "";
      for (var j = 0; j < ondas; j++) {
        var xBase = 200 + camada.meia - largura * (j + 0.5);
        var xTopo = 200 + (xBase - 200) * 0.5;
        var yTopo = camada.base - (camada.base - camada.topo) * 0.34;
        galhos += "M" + xBase.toFixed(1) + " " + (camada.base + 6) + " L" + xTopo.toFixed(1) + " " + yTopo.toFixed(1) + " ";
      }
      criarSvg("path", {
        d: galhos, stroke: "#05341c", "stroke-width": 2, "stroke-linecap": "round",
        opacity: 0.3, fill: "none"
      }, grupo);

      // Neve acumulada nas pontas da camada
      [-1, 1].forEach(function (lado) {
        criarSvg("ellipse", {
          cx: 200 + lado * camada.meia * 0.95, cy: camada.base + 2,
          rx: 10, ry: 4.5, fill: "#fff", opacity: 0.9
        }, grupo);
      });
    }
  }

  /** Calcula os 10 pontos (5 pontas) da estrela e aplica ao polígono. */
  function desenharEstrela() {
    var forma = document.getElementById("estrela-forma");
    var pontos = [];
    for (var i = 0; i < 10; i++) {
      var raio = i % 2 === 0 ? 24 : 10;
      var angulo = -Math.PI / 2 + (Math.PI / 5) * i;
      pontos.push((200 + raio * Math.cos(angulo)).toFixed(1) + "," + (38 + raio * Math.sin(angulo)).toFixed(1));
    }
    forma.setAttribute("points", pontos.join(" "));
  }

  /** Desenha as guirlandas e as luzes do pisca-pisca em duas fileiras por camada. */
  function desenharLuzes() {
    var grupoGuirlandas = document.getElementById("g-guirlandas");
    var grupoLuzes = document.getElementById("g-luzes");
    var indiceCor = 0;

    CAMADAS.forEach(function (camada) {
      [0.55, 0.88].forEach(function (fracao) {
        var disponivel = camada.meia * fracao * 0.88;
        var quantidade = Math.max(3, Math.round(disponivel / 13));
        var yFileira = camada.topo + (camada.base - camada.topo) * fracao - 3;

        // Fio da guirlanda (curva suave que passa pelas luzes)
        criarSvg("path", {
          d: "M" + (200 - disponivel).toFixed(1) + " " + yFileira.toFixed(1) +
             " Q200 " + (yFileira + 14).toFixed(1) + " " + (200 + disponivel).toFixed(1) + " " + yFileira.toFixed(1),
          fill: "none", stroke: "#ffd45e", "stroke-width": 1.2, opacity: 0.4
        }, grupoGuirlandas);

        for (var i = 0; i < quantidade; i++) {
          var t = i / (quantidade - 1);
          var x = 200 - disponivel + 2 * disponivel * t;
          var y = yFileira + 7 * Math.sin(Math.PI * t);

          var luz = criarSvg("g", { "class": "luz" }, grupoLuzes);
          luz.style.color = CORES_LUZES[indiceCor % CORES_LUZES.length];
          luz.style.animationDuration = (0.9 + Math.random() * 1.6).toFixed(2) + "s";
          luz.style.animationDelay = (-Math.random() * 2).toFixed(2) + "s";
          criarSvg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 7, "class": "halo", fill: "currentColor" }, luz);
          criarSvg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 3, fill: "currentColor" }, luz);
          indiceCor++;
        }
      });
    });
  }

  /** Desenha as bolas de Natal com brilho e tampinha dourada. */
  function desenharBolas() {
    var grupo = document.getElementById("g-bolas");
    BOLAS.forEach(function (bola) {
      var g = criarSvg("g", { "class": "bola" }, grupo);
      g.style.animationDelay = (-Math.random() * 3).toFixed(2) + "s";
      criarSvg("rect", { x: bola.x - 2, y: bola.y - bola.r - 4, width: 4, height: 4, rx: 1, fill: "#e0a21a" }, g);
      criarSvg("circle", { cx: bola.x, cy: bola.y, r: bola.r, fill: bola.cor }, g);
      criarSvg("circle", { cx: bola.x, cy: bola.y, r: bola.r, fill: "none", stroke: "#000", "stroke-opacity": 0.18 }, g);
      criarSvg("ellipse", {
        cx: bola.x - bola.r * 0.35, cy: bola.y - bola.r * 0.35,
        rx: bola.r * 0.28, ry: bola.r * 0.18, fill: "#fff", opacity: 0.7
      }, g);
    });
  }

  /** Desenha os presentes embaixo da árvore, com fita e laço. */
  function desenharPresentes() {
    var grupo = document.getElementById("g-presentes");
    PRESENTES.forEach(function (p) {
      var g = criarSvg("g", {}, grupo);
      var centro = p.x + p.w / 2;
      criarSvg("rect", { x: p.x, y: p.y, width: p.w, height: p.h, rx: 3, fill: p.caixa }, g);
      criarSvg("rect", { x: p.x, y: p.y, width: p.w * 0.35, height: p.h, rx: 3, fill: "#fff", opacity: 0.14 }, g);
      criarSvg("rect", { x: centro - 3, y: p.y, width: 6, height: p.h, fill: p.fita }, g);
      criarSvg("rect", { x: p.x, y: p.y + p.h / 2 - 3, width: p.w, height: 6, fill: p.fita }, g);
      criarSvg("ellipse", {
        cx: centro - 6, cy: p.y - 3, rx: 7, ry: 4, fill: p.fita,
        transform: "rotate(-25 " + (centro - 6) + " " + (p.y - 3) + ")"
      }, g);
      criarSvg("ellipse", {
        cx: centro + 6, cy: p.y - 3, rx: 7, ry: 4, fill: p.fita,
        transform: "rotate(25 " + (centro + 6) + " " + (p.y - 3) + ")"
      }, g);
      criarSvg("circle", { cx: centro, cy: p.y - 1, r: 3, fill: p.fita }, g);
    });
  }

  function desenharArvore() {
    desenharCamadas();
    desenharEstrela();
    desenharLuzes();
    desenharBolas();
    desenharPresentes();
  }

  // ---------------------------------------------------------------------
  // Pisca-pisca: troca as cores das luzes de tempos em tempos
  // ---------------------------------------------------------------------
  function iniciarTrocaDeCoresDasLuzes() {
    var luzes = document.querySelectorAll("#g-luzes .luz");
    var passo = 0;

    setInterval(function () {
      // Não gasta processamento se as luzes estão apagadas ou a aba está escondida
      if (!estado.luzesLigadas || document.hidden) { return; }
      passo++;
      for (var i = 0; i < luzes.length; i++) {
        luzes[i].style.color = CORES_LUZES[(i + passo) % CORES_LUZES.length];
      }
    }, 1400);
  }

  function alternarLuzes() {
    estado.luzesLigadas = !estado.luzesLigadas;
    var svg = document.getElementById("arvore-svg");
    var botao = document.getElementById("btn-luzes");

    svg.classList.toggle("apagadas", !estado.luzesLigadas);
    botao.setAttribute("aria-pressed", String(estado.luzesLigadas));
    botao.textContent = estado.luzesLigadas ? "💡 Luzes: ligadas" : "💡 Luzes: desligadas";
  }

  // ---------------------------------------------------------------------
  // Estrela do topo: giro + faíscas douradas ao clicar
  // ---------------------------------------------------------------------
  var estrelaOcupada = false;

  function dispararAnimacaoDaEstrela() {
    if (estrelaOcupada) { return; }
    estrelaOcupada = true;

    var estrela = document.getElementById("estrela-topo");
    var palco = document.getElementById("palco");
    var svg = document.getElementById("arvore-svg");
    var caixaPalco = palco.getBoundingClientRect();
    var caixaEstrela = document.getElementById("estrela-forma").getBoundingClientRect();
    var centroX = caixaEstrela.left + caixaEstrela.width / 2 - caixaPalco.left;
    var centroY = caixaEstrela.top + caixaEstrela.height / 2 - caixaPalco.top;

    // Gira a estrela e acelera o pisca-pisca por um instante
    estrela.classList.add("girando");
    svg.classList.add("festa");

    // Faíscas saindo em todas as direções
    var quantidade = 28;
    for (var i = 0; i < quantidade; i++) {
      var faisca = document.createElement("span");
      var angulo = (Math.PI * 2 * i) / quantidade + Math.random() * 0.3;
      var distancia = 50 + Math.random() * 90;
      faisca.className = "faisca";
      faisca.style.left = centroX + "px";
      faisca.style.top = centroY + "px";
      faisca.style.setProperty("--dx", (Math.cos(angulo) * distancia).toFixed(0) + "px");
      faisca.style.setProperty("--dy", (Math.sin(angulo) * distancia).toFixed(0) + "px");
      palco.appendChild(faisca);
      // Remove a faísca do HTML quando a animação terminar
      (function (elemento) {
        setTimeout(function () { if (elemento.parentNode) { elemento.parentNode.removeChild(elemento); } }, 1000);
      })(faisca);
    }

    setTimeout(function () {
      estrela.classList.remove("girando");
      svg.classList.remove("festa");
      estrelaOcupada = false;
    }, 950);
  }

  function ligarEstrela() {
    var estrela = document.getElementById("estrela-topo");
    estrela.addEventListener("click", dispararAnimacaoDaEstrela);
    // Também funciona pelo teclado (Enter ou Espaço)
    estrela.addEventListener("keydown", function (evento) {
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        dispararAnimacaoDaEstrela();
      }
    });
  }

  // ---------------------------------------------------------------------
  // Neve (canvas) — otimizada: poucos flocos, um único laço de animação
  // ---------------------------------------------------------------------
  var neve = {
    canvas: null, contexto: null, flocos: [],
    largura: 0, altura: 0, idAnimacao: null, ultimoQuadro: 0
  };

  /** Cria um floco com tamanho, velocidade e balanço próprios. */
  function criarFloco(distribuirPelaTela) {
    var raio = 0.8 + Math.pow(Math.random(), 2) * 3.2; // maioria pequena, poucos grandes
    return {
      raio: raio,
      xBase: Math.random() * neve.largura,
      y: distribuirPelaTela ? Math.random() * neve.altura : -raio * 2 - Math.random() * 60,
      velocidade: 0.35 + raio * 0.32 + Math.random() * 0.3, // maiores caem mais rápido
      amplitude: 8 + Math.random() * 22,                    // quanto balança para os lados
      frequencia: 0.008 + Math.random() * 0.02,
      fase: Math.random() * Math.PI * 2,
      opacidade: 0.4 + (raio / 4) * 0.55
    };
  }

  /** Ajusta o tamanho do canvas e a quantidade de flocos ao tamanho da tela. */
  function dimensionarNeve() {
    var cena = document.getElementById("cena");
    var caixa = cena.getBoundingClientRect();
    var densidade = Math.min(window.devicePixelRatio || 1, 2); // limita para poupar a bateria

    neve.largura = Math.max(1, Math.floor(caixa.width));
    neve.altura = Math.max(1, Math.floor(caixa.height));
    neve.canvas.width = neve.largura * densidade;
    neve.canvas.height = neve.altura * densidade;
    neve.contexto.setTransform(densidade, 0, 0, densidade, 0, 0);

    var desejada = limitar(Math.round((neve.largura * neve.altura) / 7500), 60, 170);
    if (prefereMenosMovimento) { desejada = Math.round(desejada / 2); }

    while (neve.flocos.length < desejada) { neve.flocos.push(criarFloco(true)); }
    if (neve.flocos.length > desejada) { neve.flocos.length = desejada; }
  }

  /** Um quadro da animação: move e desenha todos os flocos. */
  function desenharQuadroDaNeve(instante) {
    if (!estado.neveLigada) { neve.idAnimacao = null; return; }

    // "fator" mantém a velocidade igual em telas de 60 Hz, 120 Hz etc.
    var fator = limitar((instante - neve.ultimoQuadro) / 16.667, 0, 3);
    neve.ultimoQuadro = instante;

    var ctx = neve.contexto;
    ctx.clearRect(0, 0, neve.largura, neve.altura);
    ctx.fillStyle = "#ffffff";

    for (var i = 0; i < neve.flocos.length; i++) {
      var f = neve.flocos[i];
      f.y += f.velocidade * fator;
      f.fase += f.frequencia * fator;

      // Saiu pela parte de baixo? Volta ao topo em uma posição nova
      if (f.y - f.raio > neve.altura) {
        neve.flocos[i] = f = criarFloco(false);
      }

      var x = f.xBase + Math.sin(f.fase) * f.amplitude;
      ctx.globalAlpha = f.opacidade;
      ctx.beginPath();
      ctx.arc(x, f.y, f.raio, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    neve.idAnimacao = requestAnimationFrame(desenharQuadroDaNeve);
  }

  function iniciarNeve() {
    if (neve.idAnimacao !== null) { return; }
    neve.ultimoQuadro = performance.now();
    neve.idAnimacao = requestAnimationFrame(desenharQuadroDaNeve);
  }

  function pararNeve() {
    if (neve.idAnimacao !== null) {
      cancelAnimationFrame(neve.idAnimacao);
      neve.idAnimacao = null;
    }
    neve.contexto.clearRect(0, 0, neve.largura, neve.altura);
  }

  function prepararNeve() {
    neve.canvas = document.getElementById("neve");
    neve.contexto = neve.canvas.getContext("2d");
    dimensionarNeve();

    // Reajusta quando a janela muda de tamanho (com pequeno atraso para não pesar)
    var temporizador = null;
    window.addEventListener("resize", function () {
      clearTimeout(temporizador);
      temporizador = setTimeout(dimensionarNeve, 150);
    });

    iniciarNeve();
  }

  function alternarNeve() {
    estado.neveLigada = !estado.neveLigada;
    var botao = document.getElementById("btn-neve");
    botao.setAttribute("aria-pressed", String(estado.neveLigada));
    botao.textContent = estado.neveLigada ? "❄️ Neve: ligada" : "❄️ Neve: desligada";

    if (estado.neveLigada) { iniciarNeve(); } else { pararNeve(); }
  }

  // ---------------------------------------------------------------------
  // Contagem regressiva (horário de Brasília)
  // ---------------------------------------------------------------------

  /** Diferença entre o relógio do servidor e o do aparelho (só usada se o aparelho estiver errado). */
  function calcularDesvioDoRelogio() {
    if (typeof CONFIG.agoraServidorMs !== "number") { return 0; }
    var desvio = CONFIG.agoraServidorMs - Date.now();
    var tolerancia = CONFIG.toleranciaRelogioMs || 120000;
    return Math.abs(desvio) > tolerancia ? desvio : 0;
  }

  var desvioRelogio = 0;

  function doisDigitos(numero) {
    return numero < 10 ? "0" + numero : String(numero);
  }

  function escreverTexto(id, texto) {
    var elemento = document.getElementById(id);
    if (elemento.textContent !== texto) { elemento.textContent = texto; }
  }

  /** Troca a contagem pela mensagem de Natal. */
  function mostrarMensagemDeNatal() {
    document.getElementById("contagem").hidden = true;
    document.getElementById("natal-final").hidden = false;
    document.getElementById("titulo").textContent = "É Natal! 🎄";
  }

  /** Atualiza os números. Retorna false quando o Natal já chegou. */
  function atualizarContagem() {
    var restante = CONFIG.alvoMs - (Date.now() + desvioRelogio);
    if (typeof CONFIG.alvoMs !== "number" || restante <= 0) {
      mostrarMensagemDeNatal();
      return false;
    }

    var totalSegundos = Math.floor(restante / 1000);
    var dias = Math.floor(totalSegundos / 86400);
    var horas = Math.floor((totalSegundos % 86400) / 3600);
    var minutos = Math.floor((totalSegundos % 3600) / 60);
    var segundos = totalSegundos % 60;

    escreverTexto("dias", doisDigitos(dias));
    escreverTexto("horas", doisDigitos(horas));
    escreverTexto("minutos", doisDigitos(minutos));
    escreverTexto("segundos", doisDigitos(segundos));
    return true;
  }

  function iniciarContagem() {
    desvioRelogio = calcularDesvioDoRelogio();
    if (!atualizarContagem()) { return; }

    // Agenda a próxima atualização para o início do segundo seguinte (sem "pulos")
    function agendar() {
      var espera = 1000 - ((Date.now() + desvioRelogio) % 1000) + 5;
      setTimeout(function () {
        if (atualizarContagem()) { agendar(); }
      }, espera);
    }
    agendar();
  }

  // ---------------------------------------------------------------------
  // Mensagem especial de Natal
  // ---------------------------------------------------------------------
  var indiceMensagem = 0;

  function abrirMensagem() {
    var mensagens = CONFIG.mensagens && CONFIG.mensagens.length
      ? CONFIG.mensagens
      : ["Feliz Natal! 🎄"];

    document.getElementById("cartao-texto").textContent = mensagens[indiceMensagem % mensagens.length];
    indiceMensagem++;

    document.getElementById("cartao").hidden = false;
    document.getElementById("btn-mensagem").setAttribute("aria-pressed", "true");
    estado.mensagemAberta = true;
    document.getElementById("cartao-fechar").focus();
  }

  function fecharMensagem() {
    document.getElementById("cartao").hidden = true;
    document.getElementById("btn-mensagem").setAttribute("aria-pressed", "false");
    estado.mensagemAberta = false;
  }

  // ---------------------------------------------------------------------
  // Botões e atalhos
  // ---------------------------------------------------------------------
  function ligarBotoes() {
    document.getElementById("btn-neve").addEventListener("click", alternarNeve);
    document.getElementById("btn-luzes").addEventListener("click", alternarLuzes);
    document.getElementById("btn-mensagem").addEventListener("click", function () {
      if (estado.mensagemAberta) { fecharMensagem(); } else { abrirMensagem(); }
    });
    document.getElementById("cartao-fechar").addEventListener("click", fecharMensagem);

    // Clicar fora da caixinha também fecha
    document.getElementById("cartao").addEventListener("click", function (evento) {
      if (evento.target === this) { fecharMensagem(); }
    });
    // Tecla Esc fecha
    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape" && estado.mensagemAberta) { fecharMensagem(); }
    });
  }

  // ---------------------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------------------
  function iniciar() {
    executarComSeguranca("estrelas de fundo", criarEstrelasDeFundo);
    executarComSeguranca("árvore", desenharArvore);
    executarComSeguranca("troca de cores das luzes", iniciarTrocaDeCoresDasLuzes);
    executarComSeguranca("contagem regressiva", iniciarContagem);
    executarComSeguranca("neve", prepararNeve);
    executarComSeguranca("estrela do topo", ligarEstrela);
    executarComSeguranca("botões", ligarBotoes);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
