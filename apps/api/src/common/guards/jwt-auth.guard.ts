import {
  ConflictException,
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import { Observable } from "rxjs";

import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context) as boolean | Promise<boolean> | Observable<boolean>;
  }

  override handleRequest<TUser>(
    err: unknown,
    user: TUser,
    _info?: unknown,
    context?: ExecutionContext,
  ): TUser {
    // Erro que não é de login (o banco não respondeu, por exemplo) sobe como é e vira 500: respondendo 401, o site
    // achava que a sessão tinha acabado, apagava o login guardado e mandava a pessoa pra tela de entrar.
    if (err && !(err instanceof HttpException)) throw err;
    if (err || !user) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Autenticação necessária.",
      });
    }
    this.garantirMesmaUnidade(user as { storeId?: string | null }, context);
    return user;
  }

  /**
   * A unidade que está na tela tem que ser a da sessão. A sessão é uma só por navegador: quem trocava de loja numa
   * aba e voltava pra outra, ainda na loja anterior, publicava o carro (ou mudava o WhatsApp) na loja errada. O site
   * manda a unidade da tela em `x-unidade`; se for outra, o pedido é recusado (15/12/2026). Sem o cabeçalho (site
   * antigo, comprador, admin) nada muda.
   */
  private garantirMesmaUnidade(
    user: { storeId?: string | null },
    context?: ExecutionContext,
  ): void {
    const req = context?.switchToHttp().getRequest<{ headers?: Record<string, unknown> }>();
    const naTela = req?.headers?.["x-unidade"];
    if (typeof naTela !== "string" || !naTela || naTela === user.storeId) return;
    throw new ConflictException({
      code: "UNIT_CHANGED",
      message:
        "Você abriu outra loja em outra aba. Volte pra loja desta tela pelo menu ou atualize a página.",
    });
  }
}
