"""Apply Artifact Tool's edited cell contents to the original native package.
Retains print settings, themes and drawings that its exporter normalizes.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import xml.etree.ElementTree as ET
NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
RNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
q=lambda name:'{'+NS+'}'+name
ET.register_namespace('',NS)
ET.register_namespace('r',RNS)
def worksheet(z):
    book=ET.fromstring(z.read('xl/workbook.xml'))
    rid=book.find(q('sheets'))[0].get('{'+RNS+'}id')
    rel=next(r for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels')) if r.get('Id')==rid)
    target=rel.get('Target')
    return target.lstrip('/') if target.startswith('/') else 'xl/'+target
asset=Path('zima360-main/assets/templates/certificacion-recaudo.xlsx')
with ZipFile(asset) as original,ZipFile('tmp/certificados/plantilla-limpia.xlsx') as edited:
    original_path=worksheet(original);edited_path=worksheet(edited)
    base=ET.fromstring(original.read(original_path));new=ET.fromstring(edited.read(edited_path))
    strings=[]
    if 'xl/sharedStrings.xml' in edited.namelist():
        strings=[''.join(x.itertext()) for x in ET.fromstring(edited.read('xl/sharedStrings.xml'))]
    changes={c.get('r'):c for c in new.iter(q('c'))}
    cells={c.get('r'):c for c in base.iter(q('c'))}
    addresses=['B6']+[f'{col}{r}' for col in 'BCDEFGH' for r in range(10,16)]+['F16','G16','H16']+[f'{col}{r}' for col in 'IJK' for r in range(1,46)]
    for address in addresses:
        old=cells.get(address)
        if old is None:continue
        for child in list(old):
            if child.tag in [q('f'),q('v'),q('is')]:old.remove(child)
        old.attrib.pop('t',None)
        cell=changes.get(address)
        if cell is None:continue
        if cell.get('t')=='s':
            old.set('t','inlineStr'); inline=ET.SubElement(old,q('is'))
            ET.SubElement(inline,q('t')).text=strings[int(cell.find(q('v')).text)]
        else:
            if cell.get('t'):old.set('t',cell.get('t'))
            for child in cell:
                if child.tag in [q('f'),q('v'),q('is')]:old.append(child)
    out=Path('tmp/certificados/plantilla-conservada.xlsx')
    with ZipFile(out,'w',ZIP_DEFLATED) as target:
        for entry in original.infolist():target.writestr(entry,ET.tostring(base,encoding='utf-8',xml_declaration=True) if entry.filename==original_path else original.read(entry.filename))
asset.write_bytes(out.read_bytes())
print('Template cleared; original native styles, dimensions, printing and drawings preserved.')
