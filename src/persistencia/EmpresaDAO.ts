import { Empresa } from "../dominio/Empresa";
import type { IdPlanoEmpresa } from "../dominio/PlanoEmpresa";
import { Vaga } from "../dominio/Vaga";
import { EmpresaModel, VagaModel } from "../models";

const incluirVagas = [{ model: VagaModel, as: "vagas" }];

function plano(registro: any): any {
  return registro.get({ plain: true });
}

export class EmpresaDAO {
  async criar(empresa: Empresa): Promise<Empresa> {
    const registro = await EmpresaModel.create({
      nome: empresa.nome,
      cnpj: empresa.cnpj,
      email: empresa.email,
      senha: empresa.senha,
      telefone: empresa.telefone,
      cidade: empresa.cidade,
      plano: empresa.plano,
    });
    return this.mapearParaDominio({ ...plano(registro), vagas: [] });
  }

  async buscarPorEmail(email: string): Promise<Empresa | null> {
    const registro = await EmpresaModel.findOne({ where: { email }, include: incluirVagas });
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async buscarPorId(id: number): Promise<Empresa | null> {
    const registro = await EmpresaModel.findByPk(id, { include: incluirVagas });
    return registro ? this.mapearParaDominio(plano(registro)) : null;
  }

  async listarTodos(): Promise<Empresa[]> {
    const registros = await EmpresaModel.findAll({ include: incluirVagas });
    return registros.map((r) => this.mapearParaDominio(plano(r)));
  }

  async atualizar(empresa: Empresa): Promise<Empresa> {
    if (empresa.id == null) {
      throw new Error("Empresa deve ter um ID para ser atualizada.");
    }
    await EmpresaModel.update(
      {
        nome: empresa.nome,
        cnpj: empresa.cnpj,
        email: empresa.email,
        senha: empresa.senha,
        telefone: empresa.telefone,
        cidade: empresa.cidade,
        plano: empresa.plano,
      },
      { where: { id: empresa.id } },
    );
    const atualizada = await this.buscarPorId(empresa.id);
    if (!atualizada) throw new Error("Empresa não encontrada.");
    return atualizada;
  }

  async deletar(id: number): Promise<boolean> {
    await EmpresaModel.destroy({ where: { id } });
    return true;
  }

  async atualizarPlano(id: number, novoPlano: IdPlanoEmpresa): Promise<void> {
    await EmpresaModel.update({ plano: novoPlano }, { where: { id } });
  }

  private mapearVagas(vagas: any[]): Vaga[] {
    return (
      vagas?.map(
        (vaga: any) =>
          new Vaga(
            vaga.empresaId,
            vaga.titulo,
            vaga.dataVaga,
            vaga.horaInicio,
            vaga.duracaoHoras,
            vaga.valorHora,
            vaga.descricao,
            vaga.endereco,
            vaga.status,
            vaga.id,
            vaga.criadoEm,
            vaga.categoria,
            vaga.contratadaEm,
            vaga.comissaoPercentual,
            vaga.valorComissao,
          ),
      ) ?? []
    );
  }

  private mapearParaDominio(registro: any): Empresa {
    return new Empresa(
      registro.nome,
      registro.email,
      registro.senha,
      registro.cnpj,
      registro.telefone,
      registro.cidade,
      registro.id,
      registro.criadoEm,
      this.mapearVagas(registro.vagas || []),
      registro.plano,
    );
  }
}
