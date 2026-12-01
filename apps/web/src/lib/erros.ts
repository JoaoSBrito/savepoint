/** Erro com mensagem pronta para mostrar ao usuário. */
export class ErroDeDados extends Error {
  constructor(
    mensagem: string,
    readonly causa?: unknown,
    /** Código curto para a tela decidir o que mostrar (ex.: "sem_credenciais"). */
    readonly codigo?: string,
  ) {
    super(mensagem);
    this.name = "ErroDeDados";
  }
}

interface ErroSupabase {
  code?: string;
  message: string;
}

/** Códigos cujas mensagens já vêm escritas para o usuário pelas funções do banco. */
const CODIGOS_AMIGAVEIS = ["P0001", "P0002"];

/** Converte o erro do Supabase numa mensagem amigável. */
export function erroDeDados(error: ErroSupabase, contexto: string): ErroDeDados {
  if (error.code && CODIGOS_AMIGAVEIS.includes(error.code)) return new ErroDeDados(error.message, error);
  return new ErroDeDados(`${contexto} Seus dados estão seguros; tente de novo em instantes.`, error);
}

export const mensagemDoErro = (e: unknown, padrao: string) => (e instanceof ErroDeDados ? e.message : padrao);
