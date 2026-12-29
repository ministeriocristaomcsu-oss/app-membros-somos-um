// Dados FICTÍCIOS para o banco simulado. Nenhum nome, telefone ou e-mail aqui é de membro real.
// As datas são calculadas a partir de hoje, para os testes funcionarem em qualquer dia do ano.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const diasAtras = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const anosAtras = (anos, deslocDias = 0) => { const d = new Date(); d.setFullYear(d.getFullYear() - anos); d.setDate(d.getDate() + deslocDias); return iso(d); };

// Perfis de login usados nos testes (senha de todos: "senha-teste")
const PESSOAS = {
  'admin@teste.invalid': { id: '10000000-0000-4000-8000-000000000001', senha: 'senha-teste' },
  'secretaria@teste.invalid': { id: '10000000-0000-4000-8000-000000000002', senha: 'senha-teste' },
  'tesoureiro@teste.invalid': { id: '10000000-0000-4000-8000-000000000003', senha: 'senha-teste' },
  'midia@teste.invalid': { id: '10000000-0000-4000-8000-000000000004', senha: 'senha-teste' },
  'lider@teste.invalid': { id: '10000000-0000-4000-8000-000000000005', senha: 'senha-teste' },
  'estranho@teste.invalid': { id: '10000000-0000-4000-8000-000000000006', senha: 'senha-teste' },
  'semconfirmar@teste.invalid': { id: '10000000-0000-4000-8000-000000000007', senha: 'senha-teste', naoConfirmado: true },
};

const ID = {
  joao: 'a0000000-0000-4000-8000-000000000001', maria: 'a0000000-0000-4000-8000-000000000002', pedrinho: 'a0000000-0000-4000-8000-000000000003',
  ana: 'a0000000-0000-4000-8000-000000000004', carlos: 'a0000000-0000-4000-8000-000000000005', lucas: 'a0000000-0000-4000-8000-000000000006',
  beatriz: 'a0000000-0000-4000-8000-000000000007', inativo: 'a0000000-0000-4000-8000-000000000008', pastor: 'a0000000-0000-4000-8000-000000000009',
  culto: 'c0000000-0000-4000-8000-000000000001', celula: 'c0000000-0000-4000-8000-000000000002', celula2: 'c0000000-0000-4000-8000-000000000003',
  visNovo: 'b0000000-0000-4000-8000-000000000001', visAntigo: 'b0000000-0000-4000-8000-000000000002',
  pedido: 'd0000000-0000-4000-8000-000000000001', pedidoKids: 'd0000000-0000-4000-8000-000000000002',
  tokenJoao: 'e0000000-0000-4000-8000-000000000001',
};

const membro = (o) => ({ telefone: '', email: '', estado_civil: 'solteiro', categoria: 'membro', situacao: 'ativo', batizado: true, cep: '', endereco: 'Rua Teste', numero: '10', complemento: '', bairro: 'Centro', cidade: 'Curitiba', uf: 'PR',
  aceita_mensagens: true, lgpd_consentimento: true, observacoes: '', criado_em: '2026-01-01T12:00:00Z', atualizado_em: '2026-01-01T12:00:00Z', foto: 'membros/x.jpg', consentimento_imagem: true,
  autoriza_imagem_publica: true, conjuge_id: null, conjuge_nome: '', casamento: null, data_batismo: null, pai_id: null, mae_id: null, responsavel_nome: '', responsavel_telefone: '',
  frequenta_desde: null, aceitou_jesus: null, discipulado_inicio: null, discipulado_fim: null, minha_visto_em: null, token_link: crypto.randomUUID(), cartao_codigo: crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase(), sexo: 'masculino', ...o });

const bem = (o) => ({ quantidade: 1, estado: 'bom', situacao: 'em_uso', marca: '', serie: '', valor: null, origem: '', origem_nome: '', forma_pagamento: null, adquirido_em: null, responsavel_id: null, responsavel_nome: '',
  emprestado_id: null, emprestado_nome: '', devolver_em: null, baixa_em: null, baixa_motivo: '', foto: '', observacoes: '', conferido_em: null, conferido_por: '', criado_por: '', criado_em: '2026-01-01T00:00:00Z', ...o });

function dadosIniciais() {
  const hoje = iso(new Date());
  const diaSemana = new Date().getDay();
  return {
    usuarios_autorizados: [
      { email: 'admin@teste.invalid', nome: 'Admin Teste', administrador: true, tesoureiro: false, midia: false, criado_em: '2026-01-01T00:00:00Z' },
      { email: 'secretaria@teste.invalid', nome: 'Secretária Teste', administrador: false, tesoureiro: false, midia: false, criado_em: '2026-01-01T00:00:00Z' },
      { email: 'tesoureiro@teste.invalid', nome: 'Tesoureiro Teste', administrador: false, tesoureiro: true, midia: false, criado_em: '2026-01-01T00:00:00Z' },
      { email: 'midia@teste.invalid', nome: 'Mídia Teste', administrador: false, tesoureiro: false, midia: true, criado_em: '2026-01-01T00:00:00Z' },
    ],
    membros: [
      membro({ id: ID.joao, nome: 'João Teste da Silva', telefone: '(41) 99999-0001', email: 'joao@teste.invalid', nascimento: anosAtras(40), estado_civil: 'casado', conjuge_id: ID.maria, casamento: anosAtras(15), token_link: ID.tokenJoao }),
      membro({ id: ID.maria, nome: 'Maria Teste da Silva', sexo: 'feminino', telefone: '(41) 99999-0002', nascimento: anosAtras(38, 0), estado_civil: 'casado', conjuge_id: ID.joao, casamento: anosAtras(15) }), // aniversário HOJE
      membro({ id: ID.pedrinho, nome: 'Pedrinho Teste da Silva', telefone: '', nascimento: anosAtras(7, 5), batizado: false, categoria: 'crianca_jovem', pai_id: ID.joao, mae_id: ID.maria, endereco: '', numero: '' }),
      membro({ id: ID.ana, nome: 'Ana Teste Souza', sexo: 'feminino', telefone: '(41) 98888-0003', nascimento: anosAtras(17, 2), batizado: false, categoria: 'crianca_jovem', foto: '' }),
      membro({ id: ID.carlos, nome: 'Carlos Teste Lima', telefone: '(41) 97777-0004', nascimento: null, email: '' }),
      membro({ id: ID.lucas, nome: 'Lucas Teste Rocha', telefone: '(41) 96666-0005', nascimento: anosAtras(22, 10), categoria: 'obreiro' }),
      membro({ id: ID.beatriz, nome: 'Beatriz <b>Teste</b> Alves', sexo: 'feminino', telefone: '(41) 95555-0006', nascimento: anosAtras(30, -3), observacoes: '<img src=x onerror=alert(1)>' }),
      membro({ id: ID.inativo, nome: 'Roberto Teste Inativo', telefone: '(41) 94444-0007', situacao: 'inativo', nascimento: anosAtras(50) }),
      membro({ id: ID.pastor, nome: 'Pastor Teste Oliveira', telefone: '(41) 93333-0008', categoria: 'pastor', nascimento: anosAtras(55, 40) }),
    ],
    membros_documentos: [{ membro_id: ID.joao, cpf: '000.000.000-00', rg: '', atualizado_em: '2026-01-01T00:00:00Z' }],
    atualizacoes_cadastrais: [
      { id: ID.pedido, nome: 'Fernanda Teste Nova', telefone: '(41) 92222-0009', email: '', nascimento: '1990-05-05', sexo: 'feminino', estado_civil: 'solteiro', casamento: null, conjuge_nome: '', aceita_mensagens: true, lgpd_consentimento: true,
        situacao: 'pendente', membro_id: null, criado_em: diasAtras(1) + 'T10:00:00Z', resolvido_em: null, resolvido_por: null, foto: 'pedidos/11111111-1111-4111-8111-111111111111.jpg', consentimento_imagem: true,
        cep: '', endereco: 'Rua Nova', numero: '5', complemento: '', bairro: 'Bacacheri', cidade: 'Curitiba', uf: 'PR', pedido_para: null, campos: '', autoriza_imagem_publica: true, tipo: 'adulto', pai_nome: '', mae_nome: '', responsavel_nome: '' },
      { id: ID.pedidoKids, nome: 'Clarinha Teste da Silva', telefone: '(41) 99999-0001', email: '', nascimento: anosAtras(4), sexo: 'feminino', estado_civil: 'solteiro', casamento: null, conjuge_nome: '', aceita_mensagens: true, lgpd_consentimento: true,
        situacao: 'pendente', membro_id: null, criado_em: diasAtras(0) + 'T09:00:00Z', resolvido_em: null, resolvido_por: null, foto: 'pedidos/22222222-2222-4222-8222-222222222222.jpg', consentimento_imagem: true,
        cep: '', endereco: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', pedido_para: null, campos: '', autoriza_imagem_publica: true, tipo: 'kids', pai_nome: 'João Teste da Silva', mae_nome: 'Maria Teste da Silva', responsavel_nome: '' },
    ],
    atualizacoes_documentos: [],
    visitantes: [
      { id: ID.visNovo, nome: 'Visitante Teste Hoje', telefone: '(41) 91111-0010', email: '', bairro: '', como_conheceu: 'amigo', convidado_por: '', primeira_vez: true, pedido_oracao: 'Pela família', quer_contato_pastor: true, aceita_mensagens: true, lgpd_consentimento: true,
        primeira_visita: hoje, ultima_visita: hoje, visitas: 1, situacao: 'novo', responsavel: '', observacoes: '', origem: 'qrcode', membro_id: null, criado_em: hoje + 'T12:00:00Z', atualizado_em: hoje + 'T12:00:00Z', aceitou_jesus: null },
      { id: ID.visAntigo, nome: 'Visitante Teste Antigo', telefone: '(41) 91111-0011', email: '', bairro: '', como_conheceu: 'instagram', convidado_por: '', primeira_vez: true, pedido_oracao: '', quer_contato_pastor: false, aceita_mensagens: true, lgpd_consentimento: true,
        primeira_visita: diasAtras(8), ultima_visita: diasAtras(8), visitas: 1, situacao: 'acompanhando', responsavel: '', observacoes: '', origem: 'qrcode', membro_id: null, criado_em: diasAtras(8) + 'T12:00:00Z', atualizado_em: diasAtras(8) + 'T12:00:00Z', aceitou_jesus: diasAtras(8) },
    ],
    visitantes_contatos: [{ id: crypto.randomUUID(), visitante_id: ID.visAntigo, etapa: 'd0', canal: 'whatsapp', nota: '', feito_por: 'secretaria@teste.invalid', feito_em: diasAtras(8) + 'T15:00:00Z' }],
    pedidos_oracao: [
      { id: crypto.randomUUID(), criado_em: diasAtras(1) + 'T08:00:00Z', nome: 'Pessoa Teste', telefone: '(41) 90000-0012', pedido: 'Pela saúde da minha mãe', sigilo: false, quer_contato: true, situacao: 'novo', observacoes: '', atualizado_em: diasAtras(1) + 'T08:00:00Z' },
      { id: crypto.randomUUID(), criado_em: diasAtras(2) + 'T08:00:00Z', nome: '', telefone: '', pedido: 'Pedido particular', sigilo: true, quer_contato: false, situacao: 'novo', observacoes: '', atualizado_em: diasAtras(2) + 'T08:00:00Z' },
      { id: 'b0000000-0000-4000-8000-0000000000a1', criado_em: diasAtras(3) + 'T08:00:00Z', nome: 'João', telefone: '41999990001', pedido: 'Pelo emprego (texto que não pode aparecer na Minha Somos Um)', sigilo: true, quer_contato: false, situacao: 'orando', observacoes: '', atualizado_em: diasAtras(3) + 'T08:00:00Z' },
    ],
    patrimonio: [
      bem({ id: 'f0000000-0000-4000-8000-000000000001', numero: 1, nome: 'Cadeira plástica', categoria: 'moveis', quantidade: 50, local: 'Templo', valor: 45.5, conferido_em: '2020-01-10' }),
      bem({ id: 'f0000000-0000-4000-8000-000000000002', numero: 2, nome: 'Caixa de som <b>JBL</b>', categoria: 'som', quantidade: 2, local: 'Palco / altar', estado: 'ruim', valor: 1200, responsavel_id: ID.lucas, responsavel_nome: 'Lucas Teste Rocha', conferido_em: hoje }),
      bem({ id: 'f0000000-0000-4000-8000-000000000003', numero: 3, nome: 'Projetor', categoria: 'video', local: 'Templo', situacao: 'emprestado', emprestado_id: ID.joao, emprestado_nome: 'João Teste da Silva', devolver_em: diasAtras(2), conferido_em: hoje }),
      bem({ id: 'f0000000-0000-4000-8000-000000000004', numero: 4, nome: 'Fogão velho', categoria: 'cozinha', local: 'Cozinha', situacao: 'baixado', valor: 300, baixa_em: diasAtras(30), baixa_motivo: 'Doado' }),
    ],
    termos_doacao: [],
    termos_doacao_documentos: [],
    minha_recados: [],
    push_avisos: [],
    mural: [],
    transmissoes: [],
    cuidados: [],
    membros_dons: [],
    ajudas: [],
    enquetes: [],
    enquete_votos: [],
    conversa_horarios: [],
    propositos: [],
    biblia_marcas: [],
    cartas_proposito: [],
    leitura_marcas: [],
    kids_checkin: [],
    push_inscricoes: [],
    minha_uso: [],
    minha_semeaduras: [],
    tesouraria_config: [{ chave: 'minha_mostrar_pct', valor: true, atualizado_em: '2026-01-01T00:00:00Z', atualizado_por: '' }],
    config_mensagens: [],
    mensagens_enviadas: [],
    agenda: [
      { id: crypto.randomUUID(), tipo: 'fixo', titulo: 'Culto de Domingo', data: null, data_fim: null, dia_semana: 0, semana_do_mes: null, hora: '19h', local: 'Igreja', descricao: '', culto: true, publico: true, ativo: true, criado_em: '2026-01-01T00:00:00Z', criado_por: '' },
      { id: crypto.randomUUID(), tipo: 'evento', titulo: 'Retiro Teste', data: diasAtras(-10), data_fim: diasAtras(-9), dia_semana: null, semana_do_mes: null, hora: '8h', local: 'Chácara', descricao: 'Retiro de teste', culto: false, publico: true, ativo: true, criado_em: '2026-01-01T00:00:00Z', criado_por: '' },
      { id: crypto.randomUUID(), tipo: 'evento', titulo: 'Reunião interna de teste', data: diasAtras(-3), data_fim: null, dia_semana: null, semana_do_mes: null, hora: '20h', local: '', descricao: '', culto: false, publico: false, ativo: true, criado_em: '2026-01-01T00:00:00Z', criado_por: '' },
    ],
    atividades: [
      { id: ID.culto, nome: 'Culto de Teste (todo dia)', tipo: 'culto', dia_semana: null, horario: '19h', lider: '', local: 'Igreja', codigo: 'culto-teste', ativa: true, criado_em: '2026-01-01T00:00:00Z', lider_email: '' },
      { id: ID.celula, nome: 'Célula Teste', tipo: 'celula', dia_semana: diaSemana, horario: '20h', lider: 'Líder Teste', local: 'Casa', codigo: 'celula-teste', ativa: true, criado_em: '2026-01-01T00:00:00Z', lider_email: 'lider@teste.invalid' },
      { id: ID.celula2, nome: 'Outra Célula Teste', tipo: 'celula', dia_semana: (diaSemana + 3) % 7, horario: '20h', lider: '', local: '', codigo: 'celula-outra', ativa: true, criado_em: '2026-01-01T00:00:00Z', lider_email: 'outro-lider@teste.invalid' },
    ],
    presencas: [
      { id: crypto.randomUUID(), atividade_id: ID.culto, data: diasAtras(7), membro_id: ID.joao, nome_informado: '', telefone_informado: '', origem: 'qrcode', registrado_por: '', criado_em: diasAtras(7) + 'T22:00:00Z' },
      { id: crypto.randomUUID(), atividade_id: ID.culto, data: diasAtras(40), membro_id: ID.lucas, nome_informado: '', telefone_informado: '', origem: 'chamada', registrado_por: '', criado_em: diasAtras(40) + 'T22:00:00Z' },
    ],
    ausencias_contatos: [],
    celula_membros: [{ atividade_id: ID.celula, membro_id: ID.lucas, criado_em: '2026-01-01T00:00:00Z' }, { atividade_id: ID.celula2, membro_id: ID.carlos, criado_em: '2026-01-01T00:00:00Z' }],
    celula_relatorios: [],
    certificados: [],
    eventos_inscricao: [
      { codigo: 'jantar-teste', titulo: 'Jantar de Teste', quando: 'Sábado, 19h30', local: 'Chácara Teste', descricao: 'Jantar de confraternização (teste)', prazo: new Date(Date.now() + 5 * 864e5).toISOString(), ativo: true, criado_em: '2026-01-01T00:00:00Z' },
      { codigo: 'evento-encerrado', titulo: 'Evento Encerrado', quando: '', local: '', descricao: '', prazo: new Date(Date.now() - 864e5).toISOString(), ativo: true, criado_em: '2026-01-01T00:00:00Z' },
    ],
    inscricoes_evento: [
      { id: crypto.randomUUID(), evento: 'jantar-teste', criado_em: diasAtras(1) + 'T10:00:00Z', nome: 'João Teste da Silva', telefone: '(41) 99999-0001', acompanhantes: [{ nome: 'Maria Teste da Silva', crianca: false }], observacoes: '', pago: false, pago_em: null, forma_pagamento: null },
    ],
    comprovantes_evento: [],
    ofertas_evento: [],
    tesouraria_lancamentos: [
      { id: 'l1', data: diasAtras(0), descricao: 'Dízimo João Teste', categoria: 'Dízimos', tipo: 'entrada', fixa: false, valor: 100, forma_pagamento: 'Pix', conta_fixa_id: null, membro_id: ID.joao, criado_em: hoje + 'T10:00:00Z', criado_por: '' },
      { id: 'l2', data: diasAtras(0), descricao: 'Conta de luz', categoria: 'Luz', tipo: 'saida', fixa: false, valor: 40.5, forma_pagamento: 'Pix', conta_fixa_id: null, membro_id: null, criado_em: hoje + 'T11:00:00Z', criado_por: '' },
    ],
    tesouraria_contas_fixas: [{ id: 'f1', nome: 'Aluguel', categoria: 'Aluguel', tipo: 'saida', valor: 1000, dia_vencimento: 10, forma_pagamento: 'Pix', ativa: true, criado_em: '2026-01-01T00:00:00Z' }],
    resumo_destinatarios: [{ email: 'pastor@teste.invalid', nome: 'Pastor', ativo: true, criado_em: '2026-01-01T00:00:00Z' }],
    resumos_enviados: [],
    cultos: [
      { id: diasAtras(-2), data: { date: diasAtras(-2), hora: '19h', nome: 'Culto de Teste', funcoes: ['abertura', 'recepcao', 'oferta', 'palco', 'geral', 'estac', 'encerramento'], assign: { recepcao: ['Lucas Teste'], palco: ['João Teste'] } }, updated_at: '2026-01-01T00:00:00Z' },
    ],
    voluntarios: [
      { id: 'vol-joao', data: { nome: 'João Teste', membro_id: ID.joao, telefone: '', apelidos: [], dias: ['dom', 'ter', 'sab'], ativo: true }, updated_at: '2026-01-01T00:00:00Z' },
      { id: 'vol-lucas', data: { nome: 'Lucas Teste', membro_id: ID.lucas, telefone: '', apelidos: ['Luquinha'], dias: [], ativo: true }, updated_at: '2026-01-01T00:00:00Z' },
    ],
    avisos: [],
    envios: [],
  };
}

module.exports = { dadosIniciais, PESSOAS, ID, iso, diasAtras };
