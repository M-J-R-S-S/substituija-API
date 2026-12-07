import { Op } from "sequelize";
import { sequelize } from "../config/database";
import { Candidatura } from "../dominio/Candidatura";
import { PLANOS_EMPRESA } from "../dominio/PlanoEmpresa";
import { Vaga } from "../dominio/Vaga";
import { CandidaturaModel, EmpresaModel, ProfissionalModel, VagaModel } from "../models";

export interface CandidaturaComVaga {
  candidatura: Candidatura;
  vaga: Vaga;
  empresaNome: string;
}

export interface CandidaturaComProfissional {
  candidatura: Candidatura;
  profissional: {
    id: number;
    nome: string;
    funcao: string;
    cidade: string | null;
    anosExperiencia: number;
    notaMedia: number | null;
  };
}

class AceiteConcorrente extends Error {}

function plano(registro: any): any {
  return registro.get({ plain: true });
}

export class CandidaturaDAO {
  async criarVarias(candidaturas: Candidatura[]): Promise<Candidatura[]> {
    if (candidaturas.length === 0) return [];

    const registros = await sequelize.transaction(async (transaction) => {
      const criados: any[] = [];
      for (const c of candidaturas) {
        criados.push(
          await CandidaturaModel.create(
            { vagaId: c.vagaId, profissionalId: c.profissionalId, status: c.status },
            { transaction },
          ),
        );
      }
      return criados;
    });
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async buscarPorId(id: number): Promise<Candidatura | null> {
    const registro = await CandidaturaModel.findByPk(id);
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async listarPorVaga(vagaId: number): Promise<CandidaturaComProfissional[]> {
    const registros = await CandidaturaModel.findAll({
      where: { vagaId },
      include: [
        {
          model: ProfissionalModel,
          as: "profissional",
          attributes: ["id", "nome", "funcao", "cidade", "anosExperiencia", "notaMedia"],
        },
      ],
      order: [["criadoEm", "ASC"]],
    });
    return registros.map((r) => {
      const p = plano(r);
      return { candidatura: this.mapearParaDominio(p), profissional: p.profissional };
    });
  }

  async listarPorProfissional(profissionalId: number, status?: string): Promise<CandidaturaComVaga[]> {
    const registros = await CandidaturaModel.findAll({
      where: status ? { profissionalId, status } : { profissionalId },
      include: [
        {
          model: VagaModel,
          as: "vaga",
          include: [{ model: EmpresaModel, as: "empresa", attributes: ["nome"] }],
        },
      ],
      order: [["criadoEm", "DESC"]],
    });

    return registros.map((r) => {
      const p = plano(r);
      return {
        candidatura: this.mapearParaDominio(p),
        empresaNome: p.vaga.empresa.nome,
        vaga: new Vaga(
          p.vaga.empresaId,
          p.vaga.titulo,
          p.vaga.dataVaga,
          p.vaga.horaInicio,
          p.vaga.duracaoHoras,
          p.vaga.valorHora,
          p.vaga.descricao,
          p.vaga.endereco,
          p.vaga.status,
          p.vaga.id,
          p.vaga.criadoEm,
          p.vaga.categoria,
          p.vaga.contratadaEm,
          p.vaga.comissaoPercentual,
          p.vaga.valorComissao,
        ),
      };
    });
  }

  async buscarAceitaPorVaga(vagaId: number): Promise<Candidatura | null> {
    const registro = await CandidaturaModel.findOne({ where: { vagaId, status: "aceita" } });
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async recusarSePendente(candidatura: Candidatura): Promise<Candidatura | null> {
    if (candidatura.id == null) {
      throw new Error("Candidatura deve ter um ID para ser atualizada.");
    }

    const [alteradas] = await CandidaturaModel.update(
      { status: candidatura.status, dataResposta: candidatura.dataResposta },
      { where: { id: candidatura.id, status: "enviado" } },
    );
    if (alteradas !== 1) return null;

    const registro = await CandidaturaModel.findByPk(candidatura.id);
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async confirmarAceite(candidatura: Candidatura): Promise<Candidatura | null> {
    if (candidatura.id == null) {
      throw new Error("Candidatura deve ter um ID para ser atualizada.");
    }
    const candidaturaId = candidatura.id;

    try {
      return await sequelize.transaction(async (transaction) => {
        const [aceitas] = await CandidaturaModel.update(
          { status: candidatura.status, dataResposta: candidatura.dataResposta },
          { where: { id: candidaturaId, status: "enviado" }, transaction },
        );
        if (aceitas !== 1) throw new AceiteConcorrente();

        const vaga: any = await VagaModel.findByPk(candidatura.vagaId, {
          include: [{ model: EmpresaModel, as: "empresa", attributes: ["plano"] }],
          transaction,
        });
        if (!vaga) throw new AceiteConcorrente();

        // Franquia mensal do plano: acima dela, cobra comissão sobre o valor total da vaga.
        const agora = new Date();
        const inicioMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
        const inicioProximoMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + 1, 1));
        const contratacoesNoMes = await VagaModel.count({
          where: {
            empresaId: vaga.empresaId,
            contratadaEm: { [Op.gte]: inicioMes, [Op.lt]: inicioProximoMes },
          },
          transaction,
        });
        const planoEmpresa = PLANOS_EMPRESA[vaga.empresa.plano as keyof typeof PLANOS_EMPRESA];
        if (!planoEmpresa) throw new Error(`Plano de assinatura inválido: ${vaga.empresa.plano}`);
        const percentual =
          contratacoesNoMes < planoEmpresa.contratacoesSemComissao ? 0 : planoEmpresa.percentualComissao;
        const valorTotal = Math.round(vaga.valorHora * vaga.duracaoHoras * 100) / 100;
        const valorComissao = Math.round(valorTotal * percentual) / 100;

        const [vagasPreenchidas] = await VagaModel.update(
          { status: "preenchida", contratadaEm: agora, comissaoPercentual: percentual, valorComissao },
          { where: { id: candidatura.vagaId, status: "aberta" }, transaction },
        );
        if (vagasPreenchidas !== 1) throw new AceiteConcorrente();

        const [reservados] = await ProfissionalModel.update(
          { disponivel: false },
          { where: { id: candidatura.profissionalId, disponivel: true }, transaction },
        );
        if (reservados !== 1) throw new AceiteConcorrente();

        await CandidaturaModel.update(
          { status: "expirada" },
          {
            where: { vagaId: candidatura.vagaId, id: { [Op.ne]: candidaturaId }, status: "enviado" },
            transaction,
          },
        );

        const registro = await CandidaturaModel.findByPk(candidaturaId, { transaction });
        return this.mapearParaDominio(plano(registro));
      });
    } catch (erro) {
      if (erro instanceof AceiteConcorrente) return null;
      throw erro;
    }
  }

  private mapearParaDominio(registro: any): Candidatura {
    return new Candidatura(
      registro.vagaId,
      registro.profissionalId,
      registro.status,
      registro.dataResposta,
      registro.id,
      registro.criadoEm,
    );
  }
}
