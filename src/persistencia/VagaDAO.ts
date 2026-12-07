import { Op } from "sequelize";
import { Vaga, type StatusVaga } from "../dominio/Vaga";
import { sequelize } from "../config/database";
import { CandidaturaModel, ProfissionalModel, VagaModel } from "../models";

function plano(registro: any): any {
  return registro.get({ plain: true });
}

function escaparLike(texto: string) {
  return texto.replace(/[\\%_]/g, "\\$&");
}

export class VagaDAO {
  async criar(vaga: Vaga): Promise<Vaga> {
    const registro = await VagaModel.create({
      empresaId: vaga.empresaId,
      titulo: vaga.titulo,
      categoria: vaga.categoriaSalva,
      descricao: vaga.descricao,
      dataVaga: vaga.dataVaga,
      horaInicio: vaga.horaInicio,
      duracaoHoras: vaga.duracaoHoras,
      valorHora: vaga.valorHora,
      endereco: vaga.endereco,
      status: vaga.status,
    });
    return this.mapearParaDominio(plano(registro));
  }

  async pesquisarAbertas(termo: string = ""): Promise<Vaga[]> {
    // Cada palavra precisa aparecer em algum campo; palavras curtas ("em", "de") são ignoradas.
    const palavras = termo.split(/\s+/).filter(Boolean);
    const uteis = palavras.filter((p) => p.length > 2);
    const buscadas = uteis.length > 0 ? uteis : palavras;

    const filtros = buscadas.map((palavra) => {
      const padrao = `%${escaparLike(palavra)}%`;
      return {
        [Op.or]: [
          { titulo: { [Op.iLike]: padrao } },
          { descricao: { [Op.iLike]: padrao } },
          { endereco: { [Op.iLike]: padrao } },
        ],
      };
    });

    const registros = await VagaModel.findAll({
      where: { status: "aberta", ...(filtros.length ? { [Op.and]: filtros } : {}) },
      order: [["criadoEm", "DESC"]],
    });
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async listarPorEmpresa(empresaId: number): Promise<Vaga[]> {
    const registros = await VagaModel.findAll({ where: { empresaId }, order: [["criadoEm", "DESC"]] });
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async contarContratacoesDoMes(empresaId: number, inicio: Date, fim: Date): Promise<number> {
    return VagaModel.count({
      where: { empresaId, contratadaEm: { [Op.gte]: inicio, [Op.lt]: fim } },
    });
  }

  async listarTodas(): Promise<Vaga[]> {
    const registros = await VagaModel.findAll();
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async buscarPorId(id: number): Promise<Vaga | null> {
    const registro = await VagaModel.findByPk(id);
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async atualizar(vaga: Vaga): Promise<Vaga> {
    if (vaga.id == null) {
      throw new Error("Vaga deve ter um ID para ser atualizada.");
    }
    await VagaModel.update(
      {
        titulo: vaga.titulo,
        categoria: vaga.categoriaSalva,
        descricao: vaga.descricao,
        dataVaga: vaga.dataVaga,
        horaInicio: vaga.horaInicio,
        duracaoHoras: vaga.duracaoHoras,
        valorHora: vaga.valorHora,
        endereco: vaga.endereco,
        status: vaga.status,
      },
      { where: { id: vaga.id } },
    );
    const atualizada = await this.buscarPorId(vaga.id);
    if (!atualizada) throw new Error("Vaga não encontrada.");
    return atualizada;
  }

  async transicionarStatus(vaga: Vaga, statusAnterior: StatusVaga): Promise<Vaga | null> {
    if (vaga.id == null) {
      throw new Error("Vaga deve ter um ID para ser atualizada.");
    }
    const vagaId = vaga.id;

    return sequelize.transaction(async (transaction) => {
      const [alteradas] = await VagaModel.update(
        {
          status: vaga.status,
          ...(vaga.status === "cancelada" ? { valorComissao: 0 } : {}),
        },
        { where: { id: vagaId, status: statusAnterior }, transaction },
      );
      if (alteradas !== 1) return null;

      if (vaga.status === "cancelada") {
        await CandidaturaModel.update(
          { status: "expirada" },
          { where: { vagaId, status: "enviado" }, transaction },
        );
      }

      if (vaga.status === "cancelada" || vaga.status === "concluida") {
        const contratacao: any = await CandidaturaModel.findOne({
          where: { vagaId, status: "aceita" },
          attributes: ["profissionalId"],
          transaction,
        });
        if (contratacao) {
          await ProfissionalModel.update(
            { disponivel: true },
            { where: { id: contratacao.profissionalId }, transaction },
          );
        }
      }

      const registro = await VagaModel.findByPk(vagaId, { transaction });
      return this.mapearParaDominio(plano(registro));
    });
  }

  async remover(id: number): Promise<boolean> {
    await VagaModel.destroy({ where: { id } });
    return true;
  }

  private mapearParaDominio(registro: any): Vaga {
    return new Vaga(
      registro.empresaId,
      registro.titulo,
      registro.dataVaga,
      registro.horaInicio,
      registro.duracaoHoras,
      registro.valorHora,
      registro.descricao,
      registro.endereco,
      registro.status,
      registro.id,
      registro.criadoEm,
      registro.categoria,
      registro.contratadaEm,
      registro.comissaoPercentual,
      registro.valorComissao,
    );
  }
}
