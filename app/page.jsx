"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  BookOpen,
  Database,
  StickyNote,
  BarChart3,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Upload,
  Plus,
  Lightbulb,
  Filter,
  CircleHelp,
  CircleCheck,
  EyeOff,
  ChevronsLeft,
  Shuffle,
  Eraser,
  RotateCcw,
  Timer,
  Play,
  Pause,
  Square,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Link2,
  Clock,
} from "lucide-react";

// -------------------------------------------------------------------
// Constantes
// -------------------------------------------------------------------
const TEMAS = [
  "Ética e Estatuto da OAB",
  "Filosofia do Direito",
  "Direito Constitucional",
  "Direitos Humanos",
  "Direito Eleitoral",
  "Direito Internacional",
  "Direito Tributário",
  "Direito Financeiro",
  "Direito Administrativo",
  "Direito Ambiental",
  "Direito Civil",
  "Estatuto da Criança e do Adolescente",
  "Direito do Consumidor",
  "Direito Empresarial",
  "Direito Processual Civil",
  "Direito Penal",
  "Direito Processual Penal",
  "Direito do Trabalho",
  "Direito Processual do Trabalho",
  "Direito Previdenciário",
];

const LETRAS = ["A", "B", "C", "D"];

// -------------------------------------------------------------------
// Utilitários
// -------------------------------------------------------------------

// Preferência simples guardada no navegador (por dispositivo).
function usePreferencia(chave, padrao) {
  const [valor, setValor] = useState(padrao);
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(chave);
      if (salvo !== null) setValor(JSON.parse(salvo));
    } catch {
      /* navegador sem localStorage: fica o padrão */
    }
  }, [chave]);
  const atualizar = (novo) =>
    setValor((prev) => {
      const v = typeof novo === "function" ? novo(prev) : novo;
      try {
        localStorage.setItem(chave, JSON.stringify(v));
      } catch {
        /* ignora */
      }
      return v;
    });
  return [valor, atualizar];
}

// Embaralha sempre na mesma ordem para a mesma semente (Fisher-Yates + mulberry32).
function embaralharComSemente(lista, semente) {
  const arr = [...lista];
  let s = semente >>> 0 || 1;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// "42º Exame · Questão 15" — identifica a questão em qualquer lugar do app.
function rotuloQuestao(q) {
  if (!q) return "";
  const edicao = q.exame && q.exame.trim() ? q.exame : "Sem edição";
  return `${edicao} · Questão ${q.numero != null ? q.numero : "s/nº"}`;
}

// Nome curto da matéria para chips ("Direito Civil" -> "Civil").
function nomeCurto(tema) {
  return tema.replace("Direito ", "").replace("Estatuto da Criança e do Adolescente", "ECA");
}

// 3725 s -> "1h 02min" ; 420 s -> "7min" ; 30 s -> "0min"
function formatarDuracao(segundos) {
  const total = Math.max(0, Math.round(segundos / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}min`;
  return `${h}h ${String(m).padStart(2, "0")}min`;
}

// 3725000 ms -> "1:02:05"
function formatarRelogio(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(seg).padStart(2, "0")}`;
}

// Data local no formato AAAA-MM-DD (para agrupar por dia no fuso do navegador).
function diaLocal(data) {
  return new Date(data).toLocaleDateString("sv-SE");
}

// -------------------------------------------------------------------
// Camada de API
// -------------------------------------------------------------------
const api = {
  listarQuestoes: () => fetch("/api/questoes").then((r) => r.json()),
  criarQuestoes: (dados) =>
    fetch("/api/questoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    }).then((r) => r.json()),
  excluirQuestao: (id) => fetch(`/api/questoes/${id}`, { method: "DELETE" }),

  listarRespostas: () => fetch("/api/respostas").then((r) => r.json()),
  registrarResposta: (dados) =>
    fetch("/api/respostas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    }),
  apagarRespostas: (ids) =>
    fetch("/api/respostas", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).then((r) => {
      if (!r.ok) throw new Error("falha ao apagar respostas");
      return r.json();
    }),

  listarNotas: () => fetch("/api/notas").then((r) => r.json()),
  criarNota: (dados) =>
    fetch("/api/notas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    }).then((r) => r.json()),
  // campos: { resolvida?, questaoId?, tema?, exame? }
  atualizarNota: (id, campos) =>
    fetch(`/api/notas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(campos),
    }).then((r) => {
      if (!r.ok) throw new Error("falha ao atualizar a dúvida");
      return r.json();
    }),
  excluirNota: (id) => fetch(`/api/notas/${id}`, { method: "DELETE" }),

    listarPosicoes: () =>
    fetch("/api/posicoes").then((r) => r.json()).catch(() => ({})),
  salvarPosicao: (dados) =>
    fetch("/api/posicoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    }),

  // Se a tabela sessoes_estudo ainda não existir, o resto do app continua funcionando.
  listarSessoes: () =>
    fetch("/api/sessoes")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d) ? d : []))
      .catch(() => []),
  salvarSessao: (dados) =>
    fetch("/api/sessoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    }).then((r) => {
      if (!r.ok) throw new Error("falha ao salvar a sessão");
      return r.json();
    }),
  excluirSessao: (id) => fetch(`/api/sessoes/${id}`, { method: "DELETE" }),
};

// -------------------------------------------------------------------
// App
// -------------------------------------------------------------------
export default function App() {
  const [aba, setAba] = useState("estudar");
  const [carregado, setCarregado] = useState(false);
  const [erroConexao, setErroConexao] = useState(false);

  const [questoes, setQuestoes] = useState([]);
  const [respostas, setRespostas] = useState({});
  const [notas, setNotas] = useState([]);
  const [posicoes, setPosicoes] = useState({});
  const [sessoes, setSessoes] = useState([]);
  // Questão que a aba Dúvidas pediu para abrir no Estudar.
  const [irPara, setIrPara] = useState(null);

  function abrirQuestao(id) {
    setIrPara(id);
    setAba("estudar");
  }

  useEffect(() => {
    (async () => {
      try {
        const [q, r, n, p, s] = await Promise.all([
          api.listarQuestoes(),
          api.listarRespostas(),
          api.listarNotas(),
          api.listarPosicoes(),
          api.listarSessoes(),
        ]);
        setQuestoes(Array.isArray(q) ? q : []);
        setRespostas(r && typeof r === "object" ? r : {});
        setNotas(Array.isArray(n) ? n : []);
        setPosicoes(p && typeof p === "object" ? p : {});
        setSessoes(s);
      } catch {
        setErroConexao(true);
      } finally {
        setCarregado(true);
      }
    })();
  }, []);

  const abas = [
    { id: "estudar", nome: "Estudar", icone: BookOpen },
    { id: "banco", nome: "Banco de questões", icone: Database },
    { id: "duvidas", nome: "Dúvidas", icone: StickyNote },
    { id: "progresso", nome: "Progresso", icone: BarChart3 },
  ];

  if (!carregado) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Carregando…</div>
    );
  }

  if (erroConexao) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <p className="font-serif text-xl font-semibold text-slate-800 mb-2">Sem conexão com o banco</p>
          <p className="text-sm text-slate-500">
            Verifique a variável DATABASE_URL no arquivo .env e se as tabelas foram criadas com o
            db/schema.sql. Depois recarregue a página.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-baseline gap-3">
              <h1 className="font-serif text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                Estudo OAB
              </h1>
              <span className="text-xs text-violet-600 font-medium hidden sm:inline">
                1ª fase · banco pessoal
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 hidden md:inline">
                {questoes.length} {questoes.length === 1 ? "questão" : "questões"}
              </span>
              <Cronometro onSessaoSalva={(s) => setSessoes((prev) => [s, ...prev])} />
            </div>
          </div>
          <nav className="flex gap-1 -mb-px overflow-x-auto">
            {abas.map((a) => {
              const Icone = a.icone;
              const ativa = aba === a.id;
              const contador = a.id === "duvidas" ? notas.filter((n) => !n.resolvida).length : null;
              return (
                <button
                  key={a.id}
                  onClick={() => setAba(a.id)}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    ativa
                      ? "border-violet-600 text-violet-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icone size={16} />
                  {a.nome}
                  {contador != null && contador > 0 && (
                    <span className="ml-0.5 text-[11px] bg-amber-100 text-amber-700 rounded-full px-1.5 py-0.5">
                      {contador}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {aba === "estudar" && (
          <Estudar
            questoes={questoes}
            respostas={respostas}
            setRespostas={setRespostas}
            notas={notas}
            setNotas={setNotas}
            posicoes={posicoes}
            setPosicoes={setPosicoes}
            irPara={irPara}
            onIrParaConsumido={() => setIrPara(null)}
            onVoltarDuvidas={() => setAba("duvidas")}
          />
        )}
        {aba === "banco" && (
          <Banco
            questoes={questoes}
            setQuestoes={setQuestoes}
            setRespostas={setRespostas}
          />
        )}
        {aba === "duvidas" && (
          <Duvidas
            notas={notas}
            setNotas={setNotas}
            questoes={questoes}
            respostas={respostas}
            onAbrirQuestao={abrirQuestao}
          />
        )}
        {aba === "progresso" && (
          <Progresso
            questoes={questoes}
            respostas={respostas}
            sessoes={sessoes}
            setSessoes={setSessoes}
          />
        )}
      </main>
    </div>
  );
}

// -------------------------------------------------------------------
// Aba: Estudar
// -------------------------------------------------------------------
function Estudar({
  questoes,
  respostas,
  setRespostas,
  notas,
  setNotas,
  posicoes,
  setPosicoes,
  irPara,
  onIrParaConsumido,
  onVoltarDuvidas,
}) {
  // Se viemos da aba Dúvidas, abre direto na edição (ou matéria) daquela questão.
  const [alvoInicial] = useState(() =>
    irPara != null ? questoes.find((q) => q.id === irPara) || null : null
  );
  const [eixo, setEixo] = useState(
    alvoInicial ? (alvoInicial.exame && alvoInicial.exame.trim() ? "exame" : "tema") : "tema"
  ); // "tema" | "exame"
  const [valorAtivo, setValorAtivo] = useState(
    alvoInicial ? (alvoInicial.exame && alvoInicial.exame.trim() ? alvoInicial.exame : alvoInicial.tema) : "Todos"
  );
  const [indice, setIndice] = useState(0);
  const [mostrarDuvida, setMostrarDuvida] = useState(false);
  const [textoDuvida, setTextoDuvida] = useState("");
  const [verDuvidasDaQuestao, setVerDuvidasDaQuestao] = useState(!!alvoInicial);
  const [veioDasDuvidas, setVeioDasDuvidas] = useState(!!alvoInicial);
  const irParaRef = useRef(alvoInicial ? alvoInicial.id : null);
  // Pular para uma questão pela aba Dúvidas não deve sobrescrever "onde você parou".
  const naoSalvarProxima = useRef(false);

  useEffect(() => {
    if (irPara != null) onIrParaConsumido();
  }, []);

  // Modo "tentar de novo": questões respondidas em outra sessão aparecem em branco.
  const [ocultarRespondidas, setOcultarRespondidas] = usePreferencia("oab:ocultarRespondidas", true);
  const [embaralhar, setEmbaralhar] = usePreferencia("oab:embaralhar", false);
  const [semente, setSemente] = useState(() => Date.now());
  // Questões cujo resultado você já viu nesta sessão (respondeu agora ou pediu para ver).
  // Ao abrir pela aba Dúvidas, já mostra o gabarito (você está revisando).
  const [vistas, setVistas] = useState(() => new Set(alvoInicial ? [alvoInicial.id] : []));

  const temasComQuestoes = useMemo(() => {
    const set = new Set(questoes.map((q) => q.tema));
    return TEMAS.filter((t) => set.has(t));
  }, [questoes]);

  const examesComQuestoes = useMemo(() => {
    const set = new Set(questoes.map((q) => q.exame).filter((e) => e && e.trim()));
    return Array.from(set).sort();
  }, [questoes]);

  const opcoes = eixo === "tema" ? temasComQuestoes : examesComQuestoes;

  const filtradasBase = useMemo(() => {
    if (valorAtivo === "Todos") return questoes;
    return questoes.filter((q) => (eixo === "tema" ? q.tema : q.exame) === valorAtivo);
  }, [questoes, eixo, valorAtivo]);

  const filtradas = useMemo(
    () => (embaralhar ? embaralharComSemente(filtradasBase, semente) : filtradasBase),
    [filtradasBase, embaralhar, semente]
  );

  function trocarEixo(novo) {
    setEixo(novo);
    setValorAtivo("Todos");
    setVeioDasDuvidas(false);
  }

  const chavePos = (eixo, valor) => `${eixo}::${valor}`;
  const primeiroSalvar = useRef(true);

  // Ao trocar de tema/edição, volta para onde você parou (salvo no banco).
  useEffect(() => {
    setMostrarDuvida(false);
    setTextoDuvida("");

    const total = filtradas.length;
    if (total === 0) {
      setIndice(0);
      return;
    }

    // Veio da aba Dúvidas: vai direto para a questão da dúvida.
    if (irParaRef.current != null) {
      const i = filtradas.findIndex((q) => q.id === irParaRef.current);
      irParaRef.current = null;
      if (i >= 0) {
        if (i !== indice) naoSalvarProxima.current = true;
        setIndice(i);
        return;
      }
    }

    // Ordem embaralhada sempre começa da 1ª (a posição salva vale para a ordem normal).
    if (embaralhar) {
      setIndice(0);
      return;
    }

    let alvo = posicoes[chavePos(eixo, valorAtivo)];

    // fallback: última questão já respondida neste filtro
    if (alvo == null) {
      alvo = 0;
      for (let i = total - 1; i >= 0; i--) {
        if (respostas[filtradas[i].id]) { alvo = i; break; }
      }
    }

    setIndice(Math.min(Math.max(alvo, 0), total - 1));
  }, [valorAtivo, eixo, filtradas.length, embaralhar, semente]);

  // Salva a posição atual no banco para retomar em qualquer dispositivo.
  useEffect(() => {
    setMostrarDuvida(false);
    setTextoDuvida("");

    // não salva no primeiro render (antes da posição ser restaurada)
    if (primeiroSalvar.current) {
      primeiroSalvar.current = false;
      return;
    }
    if (naoSalvarProxima.current) {
      naoSalvarProxima.current = false;
      return;
    }
    setVerDuvidasDaQuestao(false);
    if (filtradas.length === 0) return;
    // No modo embaralhado não sobrescreve a posição da ordem normal.
    if (embaralhar) return;

    const chave = chavePos(eixo, valorAtivo);
    setPosicoes((prev) => (prev[chave] === indice ? prev : { ...prev, [chave]: indice }));
    api.salvarPosicao({ eixo, valor: valorAtivo, indice }).catch(() => {});
  }, [indice]);

  if (questoes.length === 0) {
    return (
      <VazioEstado
        titulo="Nenhuma questão ainda"
        texto="Adicione ou importe questões na aba Banco de questões para começar a estudar."
      />
    );
  }

  const questao = filtradas[indice];
  const resp = questao ? respostas[questao.id] : null;
  const respondida = !!resp;
  // Só mostra gabarito/cores se você respondeu nesta sessão, pediu para ver,
  // ou desligou o "Ocultar respostas anteriores".
  const mostrarResultado =
    !!questao && respondida && (!ocultarRespondidas || vistas.has(questao.id));
  const respondidasNoFiltro = filtradas.filter((q) => respostas[q.id]).length;
  const duvidasDaQuestao = questao ? notas.filter((n) => n.questao_id === questao.id) : [];

  function marcarVista(id) {
    setVistas((prev) => new Set(prev).add(id));
  }

  function tirarDasVistas(ids) {
    setVistas((prev) => {
      const s = new Set(prev);
      ids.forEach((id) => s.delete(id));
      return s;
    });
  }

  function removerRespostasLocais(ids) {
    setRespostas((prev) => {
      const c = { ...prev };
      ids.forEach((id) => delete c[id]);
      return c;
    });
  }

  function comecarDoInicio() {
    if (embaralhar) setSemente(Date.now()); // nova ordem, como um simulado novo
    setVistas(new Set()); // volta a esconder o que você viu nesta sessão
    setIndice(0);
  }

  async function refazerQuestao() {
    if (!window.confirm("Apagar sua resposta desta questão para respondê-la de novo?")) return;
    const id = questao.id;
    try {
      await api.apagarRespostas([id]);
    } catch {
      window.alert("Não foi possível apagar a resposta. Tente novamente.");
      return;
    }
    removerRespostasLocais([id]);
    tirarDasVistas([id]);
  }

  async function zerarFiltro() {
    const ids = filtradas.filter((q) => respostas[q.id]).map((q) => q.id);
    if (ids.length === 0) return;
    const nome = valorAtivo === "Todos" ? "todas as questões" : valorAtivo;
    const ok = window.confirm(
      `Apagar ${ids.length} ${ids.length === 1 ? "resposta" : "respostas"} de ${nome}?\n\n` +
        "As questões e suas dúvidas continuam salvas. Só o histórico de respostas " +
        "(e as estatísticas delas no Progresso) será apagado."
    );
    if (!ok) return;
    try {
      await api.apagarRespostas(ids);
    } catch {
      window.alert("Não foi possível apagar as respostas. Tente novamente.");
      return;
    }
    removerRespostasLocais(ids);
    tirarDasVistas(ids);
    setIndice(0);
  }

  async function responder(letra) {
    if (mostrarResultado) return;
    const acertou = letra === questao.correta;
    setRespostas((prev) => ({ ...prev, [questao.id]: { escolhida: letra, acertou } }));
    marcarVista(questao.id);
    try {
      await api.registrarResposta({ questaoId: questao.id, escolhida: letra, acertou });
    } catch {
      /* estado local ja atualizado */
    }
  }

  async function salvarDuvida() {
    if (!textoDuvida.trim()) return;
    const nova = await api.criarNota({
      texto: textoDuvida.trim(),
      tema: questao.tema,
      exame: questao.exame,
      questaoId: questao.id,
    });
    setNotas((prev) => [nova, ...prev]);
    setTextoDuvida("");
    setMostrarDuvida(false);
    setVerDuvidasDaQuestao(true);
  }

  return (
    <div>
      {veioDasDuvidas && (
        <div className="mb-4 flex items-center gap-2 flex-wrap text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2">
          <Link2 size={15} className="shrink-0" />
          <span>Você abriu esta questão a partir de uma dúvida.</span>
          <button onClick={onVoltarDuvidas} className="ml-auto font-medium hover:underline">
            Voltar para Dúvidas
          </button>
        </div>
      )}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-slate-400">Separar por</span>
          <SegBtn ativo={eixo === "tema"} onClick={() => trocarEixo("tema")}>
            Tema
          </SegBtn>
          <SegBtn ativo={eixo === "exame"} onClick={() => trocarEixo("exame")}>
            Edição
          </SegBtn>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={15} className="text-slate-400" />
          <Chip ativo={valorAtivo === "Todos"} onClick={() => { setValorAtivo("Todos"); setVeioDasDuvidas(false); }}>
            Todos ({questoes.length})
          </Chip>
          {eixo === "exame" && examesComQuestoes.length === 0 ? (
            <span className="text-xs text-slate-400">
              Nenhuma questão tem a edição preenchida. Informe o exame ao cadastrar para filtrar por edição.
            </span>
          ) : (
            opcoes.map((v) => (
              <Chip key={v} ativo={valorAtivo === v} onClick={() => { setValorAtivo(v); setVeioDasDuvidas(false); }}>
                {eixo === "tema" ? nomeCurto(v) : v}{" "}
                ({questoes.filter((q) => (eixo === "tema" ? q.tema : q.exame) === v).length})
              </Chip>
            ))
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap mt-3 pt-3 border-t border-slate-200">
          <AcaoBtn onClick={comecarDoInicio} disabled={filtradas.length === 0} icone={ChevronsLeft}>
            {embaralhar ? "Reiniciar (nova ordem)" : "Começar do início"}
          </AcaoBtn>
          <AcaoBtn
            ativo={embaralhar}
            onClick={() => setEmbaralhar((v) => !v)}
            icone={Shuffle}
            title="Mostra as questões do filtro em ordem aleatória"
          >
            Embaralhar
          </AcaoBtn>
          <AcaoBtn
            ativo={ocultarRespondidas}
            onClick={() => setOcultarRespondidas((v) => !v)}
            icone={EyeOff}
            title="Questões respondidas em outra sessão aparecem em branco para você tentar de novo"
          >
            Ocultar respostas anteriores
          </AcaoBtn>
          <AcaoBtn
            onClick={zerarFiltro}
            disabled={respondidasNoFiltro === 0}
            icone={Eraser}
            perigo
            title="Apaga o histórico de respostas das questões deste filtro"
          >
            Zerar progresso ({respondidasNoFiltro})
          </AcaoBtn>
        </div>
      </div>

      {!questao ? (
        <VazioEstado titulo="Sem questões neste filtro" texto="Escolha outra opção ou adicione questões." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 sm:px-6 pt-5 flex items-center justify-between text-xs">
            <span className="font-medium text-violet-700">{questao.tema}</span>
            <span className="text-slate-400 text-right">
              {questao.exame ? `${questao.exame} · ` : ""}
              {questao.numero != null ? `Questão ${questao.numero} · ` : ""}
              {indice + 1} de {filtradas.length}
            </span>
          </div>

          <div className="px-5 sm:px-6 py-4">
            <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">{questao.enunciado}</p>
          </div>

          {respondida && !mostrarResultado && (
            <div className="mx-5 sm:mx-6 mb-3 flex items-center gap-2 flex-wrap text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <EyeOff size={14} className="shrink-0" />
              <span>Você já respondeu esta questão antes. Tente lembrar antes de conferir.</span>
              <button
                onClick={() => marcarVista(questao.id)}
                className="font-medium text-violet-600 hover:underline"
              >
                Ver minha resposta anterior
              </button>
            </div>
          )}

          <div className="px-5 sm:px-6 pb-2 space-y-2">
            {questao.alternativas.map((alt) => {
              const escolhida = resp && resp.escolhida === alt.letra;
              const eCorreta = alt.letra === questao.correta;
              let cls = "border-slate-200 hover:border-violet-300 hover:bg-violet-50/40";
              if (mostrarResultado) {
                if (eCorreta) cls = "border-emerald-300 bg-emerald-50";
                else if (escolhida) cls = "border-rose-300 bg-rose-50";
                else cls = "border-slate-200 opacity-60";
              }
              return (
                <button
                  key={alt.letra}
                  onClick={() => responder(alt.letra)}
                  disabled={mostrarResultado}
                  className={`w-full text-left flex gap-3 items-start rounded-lg border px-4 py-3 transition-colors ${cls} ${
                    mostrarResultado ? "cursor-default" : "cursor-pointer"
                  }`}
                >
                  <span
                    className={`shrink-0 w-6 h-6 rounded-full grid place-items-center text-xs font-semibold ${
                      mostrarResultado && eCorreta
                        ? "bg-emerald-600 text-white"
                        : mostrarResultado && escolhida
                        ? "bg-rose-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {mostrarResultado && eCorreta ? (
                      <Check size={14} />
                    ) : mostrarResultado && escolhida ? (
                      <X size={14} />
                    ) : (
                      alt.letra
                    )}
                  </span>
                  <span className="text-sm text-slate-700 leading-relaxed pt-0.5">{alt.texto}</span>
                </button>
              );
            })}
          </div>

          {mostrarResultado && (
            <div className="mx-5 sm:mx-6 mb-2 mt-3 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2 flex-wrap text-sm font-medium mb-1">
                {resp.acertou ? (
                  <span className="text-emerald-700 flex items-center gap-1.5">
                    <CircleCheck size={16} /> Você acertou
                  </span>
                ) : (
                  <span className="text-rose-700 flex items-center gap-1.5">
                    <X size={16} /> Gabarito: alternativa {questao.correta}
                  </span>
                )}
                <button
                  onClick={refazerQuestao}
                  className="ml-auto inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-500 hover:text-violet-700"
                >
                  <RotateCcw size={13} /> Refazer esta questão
                </button>
              </div>
              {questao.comentario && (
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                  {questao.comentario}
                </p>
              )}
            </div>
          )}

          {duvidasDaQuestao.length > 0 && (
            <div className="mx-5 sm:mx-6 mt-3 mb-1 rounded-lg border border-amber-200 bg-amber-50/50">
              <button
                onClick={() => setVerDuvidasDaQuestao((v) => !v)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-800"
              >
                <StickyNote size={14} />
                {duvidasDaQuestao.length === 1
                  ? "Você tem 1 dúvida anotada nesta questão"
                  : `Você tem ${duvidasDaQuestao.length} dúvidas anotadas nesta questão`}
                {verDuvidasDaQuestao ? (
                  <ChevronUp size={14} className="ml-auto" />
                ) : (
                  <ChevronDown size={14} className="ml-auto" />
                )}
              </button>
              {verDuvidasDaQuestao && (
                <ul className="px-3 pb-3 space-y-1.5">
                  {duvidasDaQuestao.map((n) => (
                    <li
                      key={n.id}
                      className={`text-sm leading-relaxed whitespace-pre-wrap rounded-md bg-white border border-amber-100 px-3 py-2 ${
                        n.resolvida ? "line-through text-slate-400" : "text-slate-700"
                      }`}
                    >
                      {n.texto}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="px-5 sm:px-6 py-4 border-t border-slate-100 mt-3 flex items-center justify-between gap-3 flex-wrap">
            <button
              onClick={() => setMostrarDuvida((v) => !v)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 hover:text-amber-800"
            >
              <Lightbulb size={16} /> Anotar dúvida
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIndice((i) => Math.max(0, i - 1))}
                disabled={indice === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft size={16} /> Anterior
              </button>
              <button
                onClick={() => setIndice((i) => Math.min(filtradas.length - 1, i + 1))}
                disabled={indice >= filtradas.length - 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-violet-600 text-white disabled:opacity-40 hover:bg-violet-700"
              >
                Próxima <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {mostrarDuvida && (
            <div className="px-5 sm:px-6 pb-5">
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                <label className="text-xs font-medium text-amber-800 mb-1.5 block">
                  Dúvida sobre {rotuloQuestao(questao)} ({nomeCurto(questao.tema)}) — fica salva na aba
                  Dúvidas, vinculada a esta questão
                </label>
                <textarea
                  value={textoDuvida}
                  onChange={(e) => setTextoDuvida(e.target.value)}
                  rows={3}
                  placeholder="Ex.: revisar a diferença entre habeas data e mandado de segurança…"
                  className="w-full rounded-md border border-amber-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button
                    onClick={() => setMostrarDuvida(false)}
                    className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={salvarDuvida}
                    className="px-3 py-1.5 text-sm rounded-md bg-amber-600 text-white hover:bg-amber-700"
                  >
                    Salvar dúvida
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Aba: Banco de questões
// -------------------------------------------------------------------
function Banco({ questoes, setQuestoes, setRespostas }) {
  const [modo, setModo] = useState("lista");
  const [busca, setBusca] = useState("");

  const filtradas = useMemo(() => {
    const b = busca.trim().toLowerCase();
    if (!b) return questoes;
    return questoes.filter(
      (q) =>
        q.enunciado.toLowerCase().includes(b) ||
        q.tema.toLowerCase().includes(b) ||
        (q.exame || "").toLowerCase().includes(b)
    );
  }, [questoes, busca]);

  async function excluir(id) {
    await api.excluirQuestao(id);
    setQuestoes((prev) => prev.filter((q) => q.id !== id));
    setRespostas((prev) => {
      const c = { ...prev };
      delete c[id];
      return c;
    });
  }

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <SegBtn ativo={modo === "lista"} onClick={() => setModo("lista")}>
          Todas as questões
        </SegBtn>
        <SegBtn ativo={modo === "adicionar"} onClick={() => setModo("adicionar")}>
          <Plus size={15} /> Adicionar uma
        </SegBtn>
        <SegBtn ativo={modo === "importar"} onClick={() => setModo("importar")}>
          <Upload size={15} /> Importar em massa
        </SegBtn>
      </div>

      {modo === "adicionar" && (
        <FormQuestao
          onSalvar={async (q) => {
            const criadas = await api.criarQuestoes(q);
            setQuestoes((prev) => [...criadas, ...prev]);
            setModo("lista");
          }}
        />
      )}

      {modo === "importar" && (
        <Importar
          onImportar={async (novas) => {
            const criadas = await api.criarQuestoes(novas);
            setQuestoes((prev) => [...criadas, ...prev]);
            setModo("lista");
          }}
        />
      )}

      {modo === "lista" && (
        <div>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por enunciado, tema ou exame…"
            className="w-full mb-4 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200"
          />
          {filtradas.length === 0 ? (
            <VazioEstado titulo="Nada por aqui" texto="Nenhuma questão corresponde à busca." />
          ) : (
            <ul className="space-y-2">
              {filtradas.map((q) => (
                <li
                  key={q.id}
                  className="bg-white rounded-lg border border-slate-200 px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <span className="text-violet-700 font-medium">{q.tema}</span>
                      {q.exame && <span className="text-slate-400">· {q.exame}</span>}
                      <span className="text-slate-400">· gabarito {q.correta}</span>
                    </div>
                    <p className="text-sm text-slate-700 line-clamp-2">{q.enunciado}</p>
                  </div>
                  <button
                    onClick={() => excluir(q.id)}
                    className="shrink-0 text-slate-300 hover:text-rose-500 p-1"
                    title="Excluir"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function FormQuestao({ onSalvar }) {
  const [tema, setTema] = useState(TEMAS[0]);
  const [exame, setExame] = useState("");
  const [enunciado, setEnunciado] = useState("");
  const [alts, setAlts] = useState({ A: "", B: "", C: "", D: "" });
  const [correta, setCorreta] = useState("A");
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    if (!enunciado.trim()) return setErro("Escreva o enunciado.");
    if (LETRAS.some((l) => !alts[l].trim())) return setErro("Preencha as quatro alternativas.");
    setErro("");
    setEnviando(true);
    try {
      await onSalvar({
        tema,
        exame: exame.trim(),
        enunciado: enunciado.trim(),
        alternativas: LETRAS.map((l) => ({ letra: l, texto: alts[l].trim() })),
        correta,
        comentario: comentario.trim(),
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Rotulo>Tema</Rotulo>
          <select
            value={tema}
            onChange={(e) => setTema(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
          >
            {TEMAS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <Rotulo>Exame (opcional)</Rotulo>
          <input
            value={exame}
            onChange={(e) => setExame(e.target.value)}
            placeholder="Ex.: 42º Exame"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200"
          />
        </div>
      </div>

      <div>
        <Rotulo>Enunciado</Rotulo>
        <textarea
          value={enunciado}
          onChange={(e) => setEnunciado(e.target.value)}
          rows={4}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200"
        />
      </div>

      <div className="space-y-2">
        <Rotulo>Alternativas</Rotulo>
        {LETRAS.map((l) => (
          <div key={l} className="flex items-center gap-2">
            <button
              onClick={() => setCorreta(l)}
              title="Marcar como correta"
              className={`shrink-0 w-8 h-8 rounded-full text-xs font-semibold grid place-items-center border transition-colors ${
                correta === l
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : "bg-white border-slate-300 text-slate-500 hover:border-emerald-400"
              }`}
            >
              {l}
            </button>
            <input
              value={alts[l]}
              onChange={(e) => setAlts((prev) => ({ ...prev, [l]: e.target.value }))}
              placeholder={`Texto da alternativa ${l}`}
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>
        ))}
        <p className="text-xs text-slate-400">O círculo verde marca a alternativa correta.</p>
      </div>

      <div>
        <Rotulo>Comentário / gabarito comentado (opcional)</Rotulo>
        <textarea
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200"
        />
      </div>

      {erro && <p className="text-sm text-rose-600">{erro}</p>}
      <div className="flex justify-end">
        <button
          onClick={salvar}
          disabled={enviando}
          className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-50"
        >
          {enviando ? "Salvando…" : "Salvar questão"}
        </button>
      </div>
    </div>
  );
}

function Importar({ onImportar }) {
  const [texto, setTexto] = useState("");
  const [msg, setMsg] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const exemplo = `[
  {
    "tema": "Direito Civil",
    "exame": "42º Exame",
    "enunciado": "Texto da questão...",
    "alternativas": [
      { "letra": "A", "texto": "..." },
      { "letra": "B", "texto": "..." },
      { "letra": "C", "texto": "..." },
      { "letra": "D", "texto": "..." }
    ],
    "correta": "C",
    "comentario": "opcional"
  }
]`;

  async function importar() {
    try {
      const dados = JSON.parse(texto);
      if (!Array.isArray(dados)) throw new Error("O JSON precisa ser uma lista de questões.");
      const validas = dados.filter(
        (q) => q.enunciado && Array.isArray(q.alternativas) && q.correta && q.tema
      );
      if (validas.length === 0) throw new Error("Nenhuma questão válida encontrada.");
      setEnviando(true);
      await onImportar(validas);
      setMsg({ ok: true, texto: `${validas.length} questão(ões) importada(s).` });
      setTexto("");
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
      <p className="text-sm text-slate-600">
        Cole uma lista de questões em JSON. Você também pode mandar as provas no chat que eu devolvo
        neste formato pronto para colar aqui.
      </p>
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={10}
        placeholder={exemplo}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-200"
      />
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-rose-600"}`}>{msg.texto}</p>}
      <div className="flex items-center justify-between">
        <button onClick={() => setTexto(exemplo)} className="text-xs text-violet-600 hover:underline">
          Preencher com o formato de exemplo
        </button>
        <button
          onClick={importar}
          disabled={enviando}
          className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-50"
        >
          {enviando ? "Importando…" : "Importar"}
        </button>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------
// Aba: Dúvidas
// -------------------------------------------------------------------
function Duvidas({ notas, setNotas, questoes, respostas, onAbrirQuestao }) {
  const [texto, setTexto] = useState("");
  const [tema, setTema] = useState("Geral");
  const [questaoNova, setQuestaoNova] = useState(null);
  const [filtro, setFiltro] = useState("abertas");
  const [materia, setMateria] = useState("Todas");
  const [expandida, setExpandida] = useState(null); // id da dúvida com a questão aberta
  const [vinculando, setVinculando] = useState(null); // id da dúvida em vinculação
  const [questaoVinculo, setQuestaoVinculo] = useState(null);

  const questaoPorId = useMemo(() => new Map(questoes.map((q) => [q.id, q])), [questoes]);

  // Matéria da dúvida: a que foi salva nela ou, se vazia, a da questão vinculada.
  const materiaDe = (n) => n.tema || questaoPorId.get(n.questao_id)?.tema || "Geral";

  async function adicionar() {
    if (!texto.trim()) return;
    const q = questaoNova ? questaoPorId.get(questaoNova) : null;
    const nova = await api.criarNota({
      texto: texto.trim(),
      tema: q ? q.tema : tema === "Geral" ? "" : tema,
      exame: q ? q.exame : "",
      questaoId: q ? q.id : null,
    });
    setNotas((prev) => [nova, ...prev]);
    setTexto("");
    setQuestaoNova(null);
  }

  async function atualizar(id, campos) {
    try {
      const atualizada = await api.atualizarNota(id, campos);
      setNotas((prev) => prev.map((n) => (n.id === id ? atualizada : n)));
      return true;
    } catch {
      window.alert("Não foi possível salvar a alteração. Tente novamente.");
      return false;
    }
  }

  async function salvarVinculo(nota) {
    const q = questaoPorId.get(questaoVinculo);
    if (!q) return;
    const ok = await atualizar(nota.id, { questaoId: q.id, tema: q.tema, exame: q.exame });
    if (ok) {
      setVinculando(null);
      setQuestaoVinculo(null);
      setExpandida(nota.id);
    }
  }

  async function desvincular(nota) {
    if (!window.confirm("Remover o vínculo desta dúvida com a questão? A dúvida continua salva.")) return;
    const ok = await atualizar(nota.id, { questaoId: null, exame: "" });
    if (ok && expandida === nota.id) setExpandida(null);
  }

  async function excluir(id) {
    if (!window.confirm("Excluir esta dúvida?")) return;
    await api.excluirNota(id);
    setNotas((prev) => prev.filter((n) => n.id !== id));
  }

  const porStatus = notas.filter((n) =>
    filtro === "todas" ? true : filtro === "abertas" ? !n.resolvida : n.resolvida
  );

  // Contagem por matéria, na ordem do edital; "Geral" por último.
  const contagem = useMemo(() => {
    const c = {};
    for (const n of porStatus) {
      const m = materiaDe(n);
      c[m] = (c[m] || 0) + 1;
    }
    return c;
  }, [porStatus, questaoPorId]);
  // Matérias fora da lista oficial (grafia diferente) também aparecem, no fim.
  const conhecidas = [...TEMAS, "Geral"];
  const materiasComDuvidas = [
    ...conhecidas.filter((m) => contagem[m]),
    ...Object.keys(contagem).filter((m) => !conhecidas.includes(m)).sort(),
  ];

  const visiveis = materia === "Todas" ? porStatus : porStatus.filter((n) => materiaDe(n) === materia);

  // Em "Todas", agrupa por matéria; senão, uma lista só.
  const grupos =
    materia === "Todas"
      ? materiasComDuvidas.map((m) => [m, visiveis.filter((n) => materiaDe(n) === m)])
      : [[materia, visiveis]];

  return (
    <div className="grid md:grid-cols-[1fr_1.4fr] gap-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 h-fit">
        <h2 className="font-serif text-lg font-semibold text-slate-900 mb-1">Nova dúvida</h2>
        <p className="text-sm text-slate-500 mb-4">
          Escolha a matéria e, se for sobre uma questão específica, vincule-a para conseguir voltar
          nela depois.
        </p>
        <Rotulo>Matéria</Rotulo>
        <select
          value={tema}
          onChange={(e) => {
            setTema(e.target.value);
            setQuestaoNova(null);
          }}
          className="w-full mb-3 rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-200"
        >
          <option>Geral</option>
          {TEMAS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <Rotulo>Questão (opcional)</Rotulo>
        <SeletorQuestao
          questoes={questoes}
          tema={tema === "Geral" ? "" : tema}
          valor={questaoNova}
          onChange={(id) => {
            setQuestaoNova(id);
            const q = questaoPorId.get(id);
            if (q) setTema(q.tema);
          }}
        />

        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={5}
          placeholder="Escreva a dúvida…"
          className="w-full mt-3 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-200"
        />
        <button
          onClick={adicionar}
          className="mt-3 w-full px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700"
        >
          Salvar dúvida
        </button>
      </div>

      <div className="min-w-0">
        <div className="flex gap-2 mb-3">
          {[
            ["abertas", "Abertas"],
            ["resolvidas", "Resolvidas"],
            ["todas", "Todas"],
          ].map(([id, nome]) => (
            <SegBtn key={id} ativo={filtro === id} onClick={() => setFiltro(id)}>
              {nome}
            </SegBtn>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap mb-4">
          <Filter size={15} className="text-slate-400" />
          <Chip ativo={materia === "Todas"} onClick={() => setMateria("Todas")}>
            Todas as matérias ({porStatus.length})
          </Chip>
          {materiasComDuvidas.map((m) => (
            <Chip key={m} ativo={materia === m} onClick={() => setMateria(m)}>
              {nomeCurto(m)} ({contagem[m]})
            </Chip>
          ))}
        </div>

        {visiveis.length === 0 ? (
          <VazioEstado
            titulo="Sem dúvidas aqui"
            texto="As dúvidas que você anotar durante o estudo aparecem nesta lista, separadas por matéria."
          />
        ) : (
          <div className="space-y-6">
            {grupos.map(([m, lista]) => (
              <section key={m}>
                {materia === "Todas" && (
                  <h3 className="text-sm font-semibold text-violet-700 mb-2 flex items-center gap-2">
                    {m}
                    <span className="text-xs font-normal text-slate-400">{lista.length}</span>
                  </h3>
                )}
                <ul className="space-y-2">
                  {lista.map((n) => {
                    const q = n.questao_id ? questaoPorId.get(n.questao_id) : null;
                    const aberta = expandida === n.id;
                    return (
                      <li
                        key={n.id}
                        className={`bg-white rounded-lg border px-4 py-3 ${
                          n.resolvida ? "border-slate-200" : "border-amber-200"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-xs mb-1.5 flex-wrap">
                              {q ? (
                                <button
                                  onClick={() => setExpandida(aberta ? null : n.id)}
                                  className="inline-flex items-center gap-1 rounded-md bg-violet-50 border border-violet-200 text-violet-700 font-medium px-2 py-0.5 hover:bg-violet-100"
                                  title="Ver a questão"
                                >
                                  <Link2 size={12} /> {rotuloQuestao(q)}
                                  {aberta ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setVinculando(vinculando === n.id ? null : n.id);
                                    setQuestaoVinculo(null);
                                  }}
                                  className="inline-flex items-center gap-1 text-slate-400 hover:text-violet-700"
                                >
                                  <Link2 size={12} /> Vincular a uma questão
                                </button>
                              )}
                              <span className="text-slate-300">
                                {new Date(n.criada_em).toLocaleDateString("pt-BR")}
                              </span>
                            </div>
                            <p
                              className={`text-sm leading-relaxed whitespace-pre-wrap ${
                                n.resolvida ? "line-through text-slate-400" : "text-slate-700"
                              }`}
                            >
                              {n.texto}
                            </p>
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              onClick={() => atualizar(n.id, { resolvida: !n.resolvida })}
                              title={n.resolvida ? "Reabrir" : "Marcar como resolvida"}
                              className={`p-1 rounded ${
                                n.resolvida
                                  ? "text-slate-300 hover:text-slate-500"
                                  : "text-emerald-500 hover:text-emerald-600"
                              }`}
                            >
                              {n.resolvida ? <RotateCcw size={16} /> : <CircleCheck size={16} />}
                            </button>
                            <button
                              onClick={() => excluir(n.id)}
                              title="Excluir"
                              className="p-1 rounded text-slate-300 hover:text-rose-500"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        {vinculando === n.id && (
                          <div className="mt-3 rounded-lg border border-violet-200 bg-violet-50/40 p-3">
                            <SeletorQuestao
                              questoes={questoes}
                              tema={materiaDe(n) === "Geral" ? "" : materiaDe(n)}
                              valor={questaoVinculo}
                              onChange={setQuestaoVinculo}
                            />
                            <div className="flex justify-end gap-2 mt-2">
                              <button
                                onClick={() => setVinculando(null)}
                                className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => salvarVinculo(n)}
                                disabled={!questaoVinculo}
                                className="px-3 py-1.5 text-sm rounded-md bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40"
                              >
                                Vincular
                              </button>
                            </div>
                          </div>
                        )}

                        {aberta && q && (
                          <div className="mt-3">
                            <ResumoQuestao questao={q} resposta={respostas[q.id]} />
                            <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
                              <button
                                onClick={() => desvincular(n)}
                                className="text-xs text-slate-400 hover:text-rose-600"
                              >
                                Remover vínculo
                              </button>
                              <button
                                onClick={() => onAbrirQuestao(q.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-violet-600 text-white hover:bg-violet-700"
                              >
                                <ExternalLink size={14} /> Abrir no Estudar
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Escolhe uma questão por edição + número. Se houver matéria, mostra só as dela.
function SeletorQuestao({ questoes, tema, valor, onChange }) {
  const [todasMaterias, setTodasMaterias] = useState(false);
  const filtrarMateria = !!tema && !todasMaterias;
  const daMateria = useMemo(
    () => (filtrarMateria ? questoes.filter((q) => q.tema === tema) : questoes),
    [questoes, tema, filtrarMateria]
  );
  const exames = useMemo(
    () => Array.from(new Set(daMateria.map((q) => (q.exame && q.exame.trim()) || "Sem edição"))).sort(),
    [daMateria]
  );
  const selecionada = valor != null ? questoes.find((q) => q.id === valor) : null;
  const [exame, setExame] = useState(
    selecionada ? (selecionada.exame && selecionada.exame.trim()) || "Sem edição" : ""
  );

  useEffect(() => {
    if (valor == null && exame && !exames.includes(exame)) setExame("");
  }, [exames]);

  const daEdicao = daMateria
    .filter((q) => ((q.exame && q.exame.trim()) || "Sem edição") === exame)
    .sort((a, b) => (a.numero ?? 9999) - (b.numero ?? 9999));

  const alternarMaterias = tema ? (
    <button
      type="button"
      onClick={() => {
        setTodasMaterias((v) => !v);
        setExame("");
        onChange(null);
      }}
      className="text-xs text-violet-600 hover:underline"
    >
      {todasMaterias ? `Mostrar só ${nomeCurto(tema)}` : "Procurar em todas as matérias"}
    </button>
  ) : null;

  if (daMateria.length === 0) {
    return (
      <div className="space-y-1">
        <p className="text-xs text-slate-400">Nenhuma questão desta matéria no banco.</p>
        {alternarMaterias}
      </div>
    );
  }

  const cls =
    "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-200";

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <select
          value={exame}
          onChange={(e) => {
            setExame(e.target.value);
            onChange(null);
          }}
          className={cls}
        >
          <option value="">Edição…</option>
          {exames.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <select
          value={valor ?? ""}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
          disabled={!exame}
          className={`${cls} disabled:opacity-50 min-w-0`}
        >
          <option value="">{exame ? "Questão…" : "Escolha a edição primeiro"}</option>
          {daEdicao.map((q) => (
            <option key={q.id} value={q.id}>
              {q.numero != null ? `Q${q.numero}` : "s/nº"} · {filtrarMateria ? "" : `${nomeCurto(q.tema)} · `}
              {q.enunciado.slice(0, 70)}
              {q.enunciado.length > 70 ? "…" : ""}
            </option>
          ))}
        </select>
      </div>
      {selecionada && (
        <p className="text-xs text-slate-500 line-clamp-3 bg-slate-50 rounded-md px-3 py-2">
          {selecionada.enunciado}
        </p>
      )}
      {alternarMaterias}
    </div>
  );
}

// Questão completa, compacta, para revisar de dentro da aba Dúvidas.
function ResumoQuestao({ questao, resposta }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
      <div className="text-xs text-slate-500 mb-2">
        <span className="font-medium text-violet-700">{questao.tema}</span> · {rotuloQuestao(questao)}
      </div>
      <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap mb-3">
        {questao.enunciado}
      </p>
      <ul className="space-y-1.5">
        {questao.alternativas.map((alt) => {
          const eCorreta = alt.letra === questao.correta;
          const sua = resposta && resposta.escolhida === alt.letra;
          return (
            <li
              key={alt.letra}
              className={`flex gap-2 items-start text-sm rounded-md border px-3 py-2 ${
                eCorreta
                  ? "border-emerald-300 bg-emerald-50"
                  : sua
                  ? "border-rose-300 bg-rose-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <span className="font-semibold text-slate-600 shrink-0">{alt.letra})</span>
              <span className="text-slate-700 leading-relaxed">
                {alt.texto}
                {(eCorreta || sua) && (
                  <span className="block text-xs mt-0.5 font-medium">
                    {eCorreta && <span className="text-emerald-700">Gabarito</span>}
                    {eCorreta && sua && <span className="text-slate-400"> · </span>}
                    {sua && (
                      <span className={eCorreta ? "text-emerald-700" : "text-rose-700"}>
                        Sua resposta
                      </span>
                    )}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {questao.comentario && (
        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap mt-3">
          {questao.comentario}
        </p>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Aba: Progresso
// -------------------------------------------------------------------
function Progresso({ questoes, respostas, sessoes, setSessoes }) {
  const total = questoes.length;
  const respondidas = Object.keys(respostas).length;
  const acertos = Object.values(respostas).filter((r) => r.acertou).length;
  const pct = respondidas ? Math.round((acertos / respondidas) * 100) : 0;

  const porTema = useMemo(() => {
    const map = {};
    for (const q of questoes) {
      if (!map[q.tema]) map[q.tema] = { total: 0, respondidas: 0, acertos: 0 };
      map[q.tema].total++;
      const r = respostas[q.id];
      if (r) {
        map[q.tema].respondidas++;
        if (r.acertou) map[q.tema].acertos++;
      }
    }
    return Object.entries(map)
      .map(([tema, v]) => ({
        tema,
        ...v,
        pct: v.respondidas ? Math.round((v.acertos / v.respondidas) * 100) : null,
      }))
      .sort((a, b) => b.total - a.total);
  }, [questoes, respostas]);

  return (
    <div>
      <TempoDeEstudo sessoes={sessoes} setSessoes={setSessoes} />

      <h2 className="font-serif text-lg font-semibold text-slate-900 mb-3">Questões</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <Cartao rotulo="Questões" valor={total} />
        <Cartao rotulo="Respondidas" valor={respondidas} />
        <Cartao rotulo="Acertos" valor={acertos} />
        <Cartao rotulo="Aproveitamento" valor={`${pct}%`} destaque />
      </div>

      <h2 className="font-serif text-lg font-semibold text-slate-900 mb-3">Por tema</h2>
      {porTema.length === 0 ? (
        <VazioEstado titulo="Sem dados ainda" texto="Responda algumas questões para ver seu desempenho." />
      ) : (
        <ul className="space-y-3">
          {porTema.map((t) => (
            <li key={t.tema} className="bg-white rounded-lg border border-slate-200 px-4 py-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-700">{t.tema}</span>
                <span className="text-xs text-slate-500">
                  {t.respondidas}/{t.total} · {t.pct == null ? "—" : `${t.pct}%`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    t.pct == null
                      ? "bg-slate-200"
                      : t.pct >= 70
                      ? "bg-emerald-500"
                      : t.pct >= 50
                      ? "bg-amber-500"
                      : "bg-rose-500"
                  }`}
                  style={{ width: `${t.pct == null ? 0 : t.pct}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Cronômetro (cabeçalho)
// -------------------------------------------------------------------
// O relógio em andamento fica no navegador (sobrevive a recarregar a página).
// Ao encerrar, a sessão vai para o banco e entra no Progresso.
function Cronometro({ onSessaoSalva }) {
  // { inicioSessao: ms, inicioTrecho: ms | null, acumuladoMs: number } | null
  const [estado, setEstado] = usePreferencia("oab:cronometro", null);
  const [agora, setAgora] = useState(() => Date.now());
  const [salvando, setSalvando] = useState(false);
  const rodando = !!(estado && estado.inicioTrecho);

  useEffect(() => {
    if (!rodando) return;
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [rodando]);

  const totalMs = estado
    ? estado.acumuladoMs + (rodando ? Math.max(0, agora - estado.inicioTrecho) : 0)
    : 0;

  // Mostra o tempo na aba do navegador enquanto conta.
  useEffect(() => {
    const original = "Estudo OAB";
    document.title = rodando ? `${formatarRelogio(totalMs)} · ${original}` : original;
  }, [rodando, totalMs]);

  function iniciar() {
    const n = Date.now();
    setAgora(n);
    setEstado((e) =>
      e ? { ...e, inicioTrecho: n } : { inicioSessao: n, inicioTrecho: n, acumuladoMs: 0 }
    );
  }

  function pausar() {
    const n = Date.now();
    setAgora(n);
    setEstado((e) =>
      e && e.inicioTrecho
        ? { ...e, acumuladoMs: e.acumuladoMs + (n - e.inicioTrecho), inicioTrecho: null }
        : e
    );
  }

  async function encerrar() {
    if (!estado) return;
    const fim = Date.now();
    const ms = estado.acumuladoMs + (estado.inicioTrecho ? fim - estado.inicioTrecho : 0);
    const segundos = Math.round(ms / 1000);
    if (segundos < 60) {
      if (window.confirm("Menos de 1 minuto de estudo. Descartar esta sessão?")) setEstado(null);
      return;
    }
    if (!window.confirm(`Encerrar e salvar ${formatarDuracao(segundos)} de estudo?`)) return;
    setSalvando(true);
    try {
      const sessao = await api.salvarSessao({
        inicio: new Date(estado.inicioSessao).toISOString(),
        fim: new Date(fim).toISOString(),
        segundos,
      });
      onSessaoSalva(sessao);
      setEstado(null);
    } catch {
      pausar();
      window.alert(
        "Não foi possível salvar a sessão. O cronômetro ficou pausado; tente encerrar de novo."
      );
    } finally {
      setSalvando(false);
    }
  }

  function descartar() {
    if (window.confirm("Descartar o tempo desta sessão sem salvar?")) setEstado(null);
  }

  const btn =
    "p-1.5 rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none";

  return (
    <div
      className={`flex items-center gap-1 rounded-lg border pl-2 pr-1 py-1 ${
        rodando
          ? "border-violet-300 bg-violet-50"
          : estado
          ? "border-amber-300 bg-amber-50"
          : "border-slate-200 bg-white"
      }`}
      title="Cronômetro de estudo"
    >
      <Timer size={15} className={rodando ? "text-violet-600" : "text-slate-400"} />
      <span
        className={`font-mono text-sm tabular-nums min-w-[4.5rem] text-center ${
          rodando ? "text-violet-800" : estado ? "text-amber-800" : "text-slate-400"
        }`}
      >
        {formatarRelogio(totalMs)}
      </span>
      {rodando ? (
        <button onClick={pausar} className={`${btn} text-violet-700 hover:bg-violet-100`} title="Pausar">
          <Pause size={15} />
        </button>
      ) : (
        <button
          onClick={iniciar}
          className={`${btn} text-violet-700 hover:bg-violet-100`}
          title={estado ? "Continuar" : "Iniciar sessão de estudo"}
        >
          <Play size={15} />
        </button>
      )}
      {estado && (
        <>
          <button
            onClick={encerrar}
            disabled={salvando}
            className={`${btn} text-slate-600 hover:bg-white`}
            title="Encerrar e salvar"
          >
            <Square size={14} />
          </button>
          <button
            onClick={descartar}
            disabled={salvando}
            className={`${btn} text-slate-400 hover:text-rose-600 hover:bg-white hidden sm:inline-flex`}
            title="Descartar sem salvar"
          >
            <X size={14} />
          </button>
        </>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Progresso: tempo de estudo
// -------------------------------------------------------------------
function TempoDeEstudo({ sessoes, setSessoes }) {
  const hoje = diaLocal(Date.now());

  const ultimos7 = useMemo(() => {
    const dias = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() - i);
      dias.push({ chave: diaLocal(d), data: d, segundos: 0 });
    }
    const idx = new Map(dias.map((d, i) => [d.chave, i]));
    for (const s of sessoes) {
      const i = idx.get(diaLocal(s.inicio));
      if (i != null) dias[i].segundos += s.segundos;
    }
    return dias;
  }, [sessoes]);

  const segHoje = ultimos7[6].segundos;
  const seg7 = ultimos7.reduce((a, d) => a + d.segundos, 0);
  const segTotal = sessoes.reduce((a, s) => a + s.segundos, 0);
  const maxDia = Math.max(...ultimos7.map((d) => d.segundos), 1);

  async function excluir(id) {
    if (!window.confirm("Apagar esta sessão do histórico?")) return;
    await api.excluirSessao(id);
    setSessoes((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="mb-8">
      <h2 className="font-serif text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
        <Clock size={18} className="text-violet-600" /> Tempo de estudo
      </h2>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <Cartao rotulo="Hoje" valor={formatarDuracao(segHoje)} destaque />
        <Cartao rotulo="Últimos 7 dias" valor={formatarDuracao(seg7)} />
        <Cartao rotulo="Total" valor={formatarDuracao(segTotal)} />
      </div>

      {sessoes.length === 0 ? (
        <p className="text-sm text-slate-500 bg-white border border-slate-200 rounded-lg px-4 py-3">
          Use o cronômetro no topo da página: inicie ao começar a estudar e clique no quadrado para
          encerrar. Cada sessão encerrada aparece aqui.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 px-4 py-3">
            <div className="text-xs font-medium text-slate-500 mb-3">Últimos 7 dias</div>
            <div className="flex items-end gap-2 h-28">
              {ultimos7.map((d) => (
                <div key={d.chave} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {d.segundos ? formatarDuracao(d.segundos).replace(" ", "") : ""}
                  </span>
                  <div
                    className={`w-full rounded-t ${d.chave === hoje ? "bg-violet-600" : "bg-violet-300"}`}
                    style={{ height: `${(d.segundos / maxDia) * 70}%`, minHeight: d.segundos ? 3 : 0 }}
                  />
                  <span className={`text-[11px] ${d.chave === hoje ? "font-semibold text-violet-700" : "text-slate-500"}`}>
                    {d.data.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 px-4 py-3">
            <div className="text-xs font-medium text-slate-500 mb-2">Sessões recentes</div>
            <ul className="divide-y divide-slate-100">
              {sessoes.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-1.5 text-sm">
                  <span className="text-slate-500 tabular-nums">
                    {new Date(s.inicio).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}{" "}
                    {new Date(s.inicio).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <span className="font-medium text-slate-800">{formatarDuracao(s.segundos)}</span>
                  <button
                    onClick={() => excluir(s.id)}
                    className="ml-auto p-1 text-slate-300 hover:text-rose-500"
                    title="Apagar sessão"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// UI auxiliares
// -------------------------------------------------------------------
function Chip({ ativo, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
        ativo
          ? "bg-violet-600 border-violet-600 text-white"
          : "bg-white border-slate-200 text-slate-600 hover:border-violet-300"
      }`}
    >
      {children}
    </button>
  );
}

// Botão da barra de ações do Estudar (pode funcionar como liga/desliga).
function AcaoBtn({ ativo, onClick, disabled, icone: Icone, perigo, title, children }) {
  let cls = "bg-white border-slate-200 text-slate-600 hover:border-slate-300";
  if (ativo) cls = "bg-violet-50 border-violet-300 text-violet-700";
  else if (perigo) cls = "bg-white border-slate-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50/50";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={ativo === undefined ? undefined : ativo}
      className={`inline-flex items-center gap-1.5 text-xs sm:text-sm px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-40 disabled:pointer-events-none ${cls}`}
    >
      {Icone && <Icone size={15} />}
      {children}
    </button>
  );
}

function SegBtn({ ativo, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg border transition-colors ${
        ativo
          ? "bg-slate-900 border-slate-900 text-white"
          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
      }`}
    >
      {children}
    </button>
  );
}

function Rotulo({ children }) {
  return <label className="block text-xs font-medium text-slate-500 mb-1.5">{children}</label>;
}

function Cartao({ rotulo, valor, destaque }) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        destaque ? "border-violet-200 bg-violet-50" : "border-slate-200 bg-white"
      }`}
    >
      <div className={`text-xl sm:text-2xl font-semibold ${destaque ? "text-violet-700" : "text-slate-900"}`}>
        {valor}
      </div>
      <div className="text-xs text-slate-500 mt-0.5">{rotulo}</div>
    </div>
  );
}

function VazioEstado({ titulo, texto }) {
  return (
    <div className="text-center py-16 px-4">
      <p className="font-serif text-lg font-semibold text-slate-700 mb-1">{titulo}</p>
      <p className="text-sm text-slate-500 max-w-sm mx-auto">{texto}</p>
    </div>
  );
}