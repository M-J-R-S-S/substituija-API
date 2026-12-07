import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";

const opcoes = (tableName: string) => ({ tableName, timestamps: false });
const criadoEm = { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "criado_em" };
const id = { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true };

export const EmpresaModel = sequelize.define(
  "Empresa",
  {
    id,
    nome: { type: DataTypes.STRING, allowNull: false },
    cnpj: { type: DataTypes.STRING, allowNull: false, unique: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    senha: { type: DataTypes.STRING, allowNull: false },
    telefone: { type: DataTypes.STRING, allowNull: true },
    cidade: { type: DataTypes.STRING, allowNull: true },
    plano: { type: DataTypes.STRING, allowNull: false, defaultValue: "ESSENCIAL" },
    criadoEm,
  },
  opcoes("empresas"),
);

export const ProfissionalModel = sequelize.define(
  "Profissional",
  {
    id,
    nome: { type: DataTypes.STRING, allowNull: false },
    cpf: { type: DataTypes.STRING, allowNull: false, unique: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    senha: { type: DataTypes.STRING, allowNull: false },
    telefone: { type: DataTypes.STRING, allowNull: true },
    cidade: { type: DataTypes.STRING, allowNull: true },
    funcao: { type: DataTypes.STRING, allowNull: false },
    categoria: { type: DataTypes.STRING, allowNull: true },
    anosExperiencia: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: "anos_experiencia" },
    notaMedia: { type: DataTypes.FLOAT, allowNull: true, defaultValue: 0, field: "nota_media" },
    disponivel: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    criadoEm,
  },
  opcoes("profissionais"),
);

export const VagaModel = sequelize.define(
  "Vaga",
  {
    id,
    empresaId: { type: DataTypes.INTEGER, allowNull: false, field: "empresa_id" },
    titulo: { type: DataTypes.STRING, allowNull: false },
    categoria: { type: DataTypes.STRING, allowNull: true },
    descricao: { type: DataTypes.TEXT, allowNull: true },
    dataVaga: { type: DataTypes.DATE, allowNull: false, field: "data_vaga" },
    horaInicio: { type: DataTypes.STRING, allowNull: false, field: "hora_inicio" },
    duracaoHoras: { type: DataTypes.INTEGER, allowNull: false, field: "duracao_horas" },
    valorHora: { type: DataTypes.FLOAT, allowNull: false, field: "valor_hora" },
    endereco: { type: DataTypes.STRING, allowNull: true },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: "aberta" },
    contratadaEm: { type: DataTypes.DATE, allowNull: true, field: "contratada_em" },
    comissaoPercentual: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0, field: "comissao_percentual" },
    valorComissao: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0, field: "valor_comissao" },
    criadoEm,
  },
  opcoes("vagas"),
);

export const CandidaturaModel = sequelize.define(
  "Candidatura",
  {
    id,
    vagaId: { type: DataTypes.INTEGER, allowNull: false, field: "vaga_id" },
    profissionalId: { type: DataTypes.INTEGER, allowNull: false, field: "profissional_id" },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: "enviado" },
    dataResposta: { type: DataTypes.DATE, allowNull: true, field: "data_resposta" },
    criadoEm,
  },
  {
    ...opcoes("candidaturas"),
    indexes: [{ unique: true, fields: ["vaga_id", "profissional_id"] }],
  },
);

export const AvaliacaoModel = sequelize.define(
  "Avaliacao",
  {
    id,
    vagaId: { type: DataTypes.INTEGER, allowNull: false, field: "vaga_id" },
    avaliadorTipo: { type: DataTypes.STRING, allowNull: false, field: "avaliador_tipo" },
    nota: { type: DataTypes.INTEGER, allowNull: false },
    comentario: { type: DataTypes.TEXT, allowNull: true },
    criadoEm,
  },
  {
    ...opcoes("avaliacoes"),
    indexes: [{ unique: true, fields: ["vaga_id", "avaliador_tipo"] }],
  },
);

// ---------- Relacionamentos ----------
// Empresa 1:N Vaga
EmpresaModel.hasMany(VagaModel, { foreignKey: "empresaId", as: "vagas", onDelete: "CASCADE" });
VagaModel.belongsTo(EmpresaModel, { foreignKey: "empresaId", as: "empresa" });

// Vaga 1:N Candidatura  e  Profissional 1:N Candidatura (Vaga N:M Profissional)
VagaModel.hasMany(CandidaturaModel, { foreignKey: "vagaId", as: "candidaturas", onDelete: "CASCADE" });
CandidaturaModel.belongsTo(VagaModel, { foreignKey: "vagaId", as: "vaga" });
ProfissionalModel.hasMany(CandidaturaModel, { foreignKey: "profissionalId", as: "candidaturas", onDelete: "CASCADE" });
CandidaturaModel.belongsTo(ProfissionalModel, { foreignKey: "profissionalId", as: "profissional" });

// Vaga 1:N Avaliacao
VagaModel.hasMany(AvaliacaoModel, { foreignKey: "vagaId", as: "avaliacoes", onDelete: "CASCADE" });
AvaliacaoModel.belongsTo(VagaModel, { foreignKey: "vagaId", as: "vaga" });
