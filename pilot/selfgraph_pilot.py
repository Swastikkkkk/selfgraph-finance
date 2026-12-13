import asyncio, json, time, logging, warnings
warnings.filterwarnings('ignore'); logging.disable(logging.WARNING)
from selfgraph import SelfGraph, KuzuStore
pages=[json.loads(l) for l in open('/mnt/project-files/hydradb-proveit/data/pages.jsonl')]
docs={'3M_2018_10K','3M_2022_10K','AMCOR_2023_10K'}
sel=[p for p in pages if p['doc'] in docs and p['text']]
async def main():
    async with SelfGraph(store=KuzuStore('/home/user/pilot/kz'), level='light') as g:
        t=time.time()
        for p in sel:
            txt=p['text'].replace('\x00',' ').encode('utf-8','ignore').decode('utf-8')
            await g.insert.text(txt, source_id=f"{p['doc']}#p{p['page']}", metadata={'doc':p['doc'],'page':p['page']})
        print('inserted',len(sel),'pages in',round(time.time()-t,1),'s')
        r=await g.retrieve('What is the FY2018 capital expenditure amount (in USD millions) for 3M?')
        print([a for a in dir(r) if not a.startswith('_')])
        print(r.context[:1200])
asyncio.run(main())
