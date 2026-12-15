/**
 * LoginDto / CriarSenhaNovaDto — o nome do navegador nunca impede a pessoa de entrar (15/12/2026).
 */
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";

import { LoginDto } from "./login.dto";
import { CriarSenhaNovaDto } from "./senha.dto";

// o último pedaço do texto do navegador de dentro do Facebook no iPhone
const FACEBOOK =
  "[FBAN/FBIOS;FBAV/428.0.0.26.108;FBBV/506159820;FBDV/iPhone13,2;FBMD/iPhone;FBSN/iOS;FBSV/16.6;FBSS/3;FBID/phone;FBLC/pt_BR;FBOP/5]";

describe("deviceLabel", () => {
  it("corta em 80 letras em vez de recusar o login", () => {
    const dto = plainToInstance(LoginDto, {
      email: "a@b.com",
      password: "senha12345",
      deviceLabel: FACEBOOK,
    });
    expect(FACEBOOK.length).toBeGreaterThan(80);
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.deviceLabel).toHaveLength(80);

    const nova = plainToInstance(CriarSenhaNovaDto, {
      resetToken: "t",
      password: "senha12345",
      deviceLabel: FACEBOOK,
    });
    expect(validateSync(nova)).toHaveLength(0);
  });

  it("o que não é texto continua recusado", () => {
    const dto = plainToInstance(LoginDto, {
      email: "a@b.com",
      password: "x",
      deviceLabel: { a: 1 },
    });
    expect(validateSync(dto).map((e) => e.property)).toEqual(["deviceLabel"]);
  });
});
