import { col, fn, Op } from "sequelize";
import { sequelize } from "../config/database";
import { Avaliacao } from "../dominio/Avaliacao";
import { AvaliacaoModel, CandidaturaModel, ProfissionalModel } from "../models";

function plano(registro: any): any {
  return registro.get({ plain: true });
}

export class AvaliacaoDAO {
  async criar(avaliacao: Avaliacao): Promise<Avaliacao> {
    return sequelize.transaction(async (transaction) => {
      const registro = await AvaliacaoModel.create(
        {
          vagaId: avaliacao.vagaId,
          avaliadorTipo: avaliacao.avaliadorTipo,
          nota: avaliacao.nota,
          comentario: avaliacao.comentario,
        },
        { transaction },
      );

      // Quando a empresa avalia, recalcula a nota média do profissional contratado.
      if (avaliacao.avaliadorTipo === "EMPRESA") {
        const contratacao: any = await CandidaturaModel.findOne({
          where: { vagaId: avaliacao.vagaId, status: "aceita" },
          attributes: ["profissionalId"],
          transaction,
        });
        if (contratacao) {
          const vagasDoProfissional: any[] = await CandidaturaModel.findAll({
            where: { profissionalId: contratacao.profissionalId, status: "aceita" },
            attributes: ["vagaId"],
            transaction,
          });
          const media: any = await AvaliacaoModel.findOne({
            attributes: [[fn("AVG", col("nota")), "media"]],
            where: {
              vagaId: { [Op.in]: vagasDoProfissional.map((c) => c.vagaId) },
              avaliadorTipo: "EMPRESA",
            },
            raw: true,
            transaction,
          });
          const valor = Math.round(Number(media?.media ?? 0) * 10) / 10;
          await ProfissionalModel.update(
            { notaMedia: valor },
            { where: { id: contratacao.profissionalId }, transaction },
          );
        }
      }

      return this.mapearParaDominio(plano(registro));
    });
  }

  async listarPorVaga(vagaId: number): Promise<Avaliacao[]> {
    const registros = await AvaliacaoModel.findAll({ where: { vagaId }, order: [["criadoEm", "ASC"]] });
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async buscarPorVagaETipo(vagaId: number, avaliadorTipo: string): Promise<Avaliacao | null> {
    const registro = await AvaliacaoModel.findOne({ where: { vagaId, avaliadorTipo } });
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  private mapearParaDominio(registro: any): Avaliacao {
    return new Avaliacao(
      registro.vagaId,
      registro.avaliadorTipo,
      registro.nota,
      registro.comentario,
      registro.id,
      registro.criadoEm,
    );
  }
}
