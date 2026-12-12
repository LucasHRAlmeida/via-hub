// Iniciativa VIA — window.VIA. Documentação de props; não é checada.

export interface BrandMarkProps {
  /** Mostra "Vida Integrada e Autônoma" sob VIA. Padrão: true. */
  tagline?: boolean;
  /** Sobre faixa navy: pinta em `on-navy`. */
  onNavy?: boolean;
  className?: string;
}

export interface ButtonProps {
  /** primary: branco sobre navy (herói). secondary: contorno claro sobre navy. light: navy sobre fundo claro. Padrão: light. */
  variant?: 'primary' | 'secondary' | 'light';
  /** Com href vira <a>; sem, <button type="button">. */
  href?: string;
  children: React.ReactNode;
  className?: string;
}

export interface EyebrowProps {
  children: React.ReactNode;
  onNavy?: boolean;
  className?: string;
}

export interface StatusBadgeProps {
  /** live = No ar (ponto verde), beta (ponto âmbar), reserved = Reservado (ponto ciano). */
  status?: 'live' | 'beta' | 'reserved';
  /** Substitui o texto padrão. */
  children?: React.ReactNode;
  className?: string;
}

export interface EpistemicLabelProps {
  /** Os cinco rótulos do modo operacional. */
  kind: 'verificado' | 'inferido' | 'proposto' | 'executado' | 'lacuna';
  /** Nota curta: a fonte, o teste ou o que falta. */
  children?: React.ReactNode;
  className?: string;
}

export interface DestaqueProps {
  /** formal (grifo âmbar) · clinica (grifo ciano) · governanca (sublinhado verde) · etica (grifo navy). */
  tipo: 'formal' | 'clinica' | 'governanca' | 'etica';
  /** Mostra o número da camada (01–04) em sobrescrito. */
  numero?: boolean;
  children: React.ReactNode;
  className?: string;
}

export interface GuiaDeLeituraProps {
  /** Padrão: "Bastidores · guia de leitura". */
  titulo?: string;
  /** Rótulo de cada camada para a peça, ex. { formal: 'Fundamento formal (Shannon e entropia)' }. */
  nomes?: Partial<Record<'formal' | 'clinica' | 'governanca' | 'etica', string>>;
  className?: string;
}

export interface CostLevelProps {
  /** 0 leitura · 1 etapas já pagas · 2 crédito pago por uso · 3 HUMAN_GATE. */
  level: 0 | 1 | 2 | 3;
  /** Substitui a descrição padrão do nível (ex.: a operação concreta). */
  label?: string;
  className?: string;
}
