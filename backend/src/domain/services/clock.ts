// As regras recebem a hora em vez de ler o relógio: assim os testes escolhem a data.
export type Clock = () => Date;
