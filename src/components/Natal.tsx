import { useEffect, useRef } from 'react'
import '../styles/natal.css'

function Particulas({tipo, total}: {tipo:string; total:number}) {
  return <div aria-hidden="true" className={'nx-part '+tipo}>{Array.from({length:total},(_,i)=>
    <i key={i} style={{left:(i*37%101)+'%',top:(i*61%101)+'%', animationDelay:-(i*0.73)+'s', animationDuration:((tipo==='nx-snow'?6:1.4)*(1+i%7/8))+'s'}}/>
  )}</div>
}

export function Paisagem({saude}:{saude:boolean}) {
  return <div aria-hidden="true" className={'nx-hero '+(saude?'nx-forest':'nx-factory')}>
    {saude ? <>
      <div className="nx-aurora"/>
      <div className="nx-mage"><img src="/natal/guardiao.webp" alt=""/><img src="/natal/guardiao.webp" alt=""/><Particulas tipo="nx-magic" total={30}/></div>
      <strong>Saúde da Marca</strong>
    </> : <img className="nx-flight" src="/natal/treno.webp" alt=""/>}
    <Particulas tipo="nx-snow" total={48}/>
  </div>
}

export function Noel(){
  return <div aria-hidden="true" className="nx-shaft">
    <div className="nx-santa"><img src="/natal/noel.webp" alt=""/><img src="/natal/noel.webp" alt=""/></div>
  </div>
}

export function Envelope({abrir}:{abrir:()=>void}) {
  return <button className="nx-mail" onClick={abrir}>
    <Particulas tipo="nx-glow" total={12}/><span>Rever homenagem</span>
  </button>
}

export function Carta({fechar}:{fechar:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!; el.showModal(); return ()=>el.close()},[])
  return <dialog className="nx-letter" ref={ref} onCancel={fechar} aria-label="Mensagem de Natal">
    <p>A você, que veio conferir os números durante as nossas férias coletivas, quero agradecer imensamente por este ano. Agradeço pelas amizades que fizemos, pela liderança próxima, pelas batalhas que vencemos, pelas vitórias que celebramos e pelos desafios que superamos juntos.</p>
    <p>Que 2027 seja o nosso ano de colheita! Que possamos colher os frutos do que plantamos em 2026 e continuar construindo juntos essa história.</p>
    <p>Meus sinceros parabéns a todos pela meta que alcançamos com tanto suor e dedicação!</p>
    <p>Desejo a todos um feliz Natal e um próspero ano novo! Muito obrigado!</p>
    <button onClick={fechar}>Entrar no Dashboard</button>
  </dialog>
}
