import { Profissional } from "../dominio/Profissional";
import { ProfissionalModel } from "../models";

function plano(registro: any): any {
  return registro.get({ plain: true });
}

function dados(p: Profissional) {
  return {
    nome: p.nome,
    cpf: p.cpf,
    email: p.email,
    senha: p.senha,
    telefone: p.telefone,
    cidade: p.cidade,
    funcao: p.funcao,
    categoria: p.categoria,
    anosExperiencia: p.anosExperiencia,
    notaMedia: p.notaMedia,
    disponivel: p.disponivel,
  };
}

export class ProfissionalDAO {
  async criar(profissional: Profissional): Promise<Profissional> {
    const registro = await ProfissionalModel.create(dados(profissional));
    return this.mapearParaDominio(plano(registro));
  }

  async buscarPorEmail(email: string): Promise<Profissional | null> {
    const registro = await ProfissionalModel.findOne({ where: { email } });
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async buscarPorId(id: number): Promise<Profissional | null> {
    const registro = await ProfissionalModel.findByPk(id);
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async listarTodos(): Promise<Profissional[]> {
    const registros = await ProfissionalModel.findAll();
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async listarDisponiveis(): Promise<Profissional[]> {
    const registros = await ProfissionalModel.findAll({ where: { disponivel: true } });
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async atualizar(profissional: Profissional): Promise<Profissional> {
    if (profissional.id == null) {
      throw new Error("Profissional deve ter um ID para ser atualizado.");
    }
    await ProfissionalModel.update(dados(profissional), { where: { id: profissional.id } });
    const atualizado = await this.buscarPorId(profissional.id);
    if (!atualizado) throw new Error("Profissional não encontrado.");
    return atualizado;
  }

  async atualizarNotaMedia(id: number, notaMedia: number): Promise<void> {
    await ProfissionalModel.update({ notaMedia }, { where: { id } });
  }

  async deletar(id: number): Promise<boolean> {
    await ProfissionalModel.destroy({ where: { id } });
    return true;
  }

  private mapearParaDominio(registro: any): Profissional {
    return new Profissional(
      registro.nome,
      registro.email,
      registro.senha,
      registro.cpf,
      registro.funcao,
      registro.anosExperiencia,
      registro.telefone,
      registro.cidade,
      registro.notaMedia,
      registro.disponivel,
      registro.id,
      registro.criadoEm,
      registro.categoria,
    );
  }
}
