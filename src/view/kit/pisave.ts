import '../../pisave.css';

export const NASLOVNA = 'Caprasimo';
export const BESEDILNA = 'Baloo 2';

/** Pred risanjem na platno morajo biti pisave naložene, tudi razširjeni nabor s šumniki. */
export async function naloziPisave(): Promise<void> {
  const vzorec = 'Aa čšžČŠŽ 0123';
  await Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 32px "${BESEDILNA}"`, vzorec))
    .concat(document.fonts.load(`400 32px "${NASLOVNA}"`, vzorec)));
}
