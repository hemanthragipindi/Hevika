import os
import glob
import re

directory = r'a:\fintech\frontend\src\features\admin\pages'
files = glob.glob(os.path.join(directory, '*.tsx'))

for filepath in files:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
        
    modified = False
    
    # Check if there are any <input tags
    if re.search(r'<input\b', content) and not re.search(r'<input\b[^>]*type=[\"\']checkbox[\"\']', content) and not re.search(r'<input\b[^>]*type=[\"\']radio[\"\']', content):
        # We need to replace all <input that are not already <InputField
        new_content = re.sub(r'<input\b', r'<InputField', content)
        
        if new_content != content:
            content = new_content
            # Remove className="input-field" if it exists because InputField uses inline styles or form-control
            content = re.sub(r'className=[\"\']input-field[\"\']\s*', '', content)
            content = re.sub(r'className=[\"\']form-control[\"\']\s*', '', content)
            
            # Add import if missing
            if 'InputField' not in content[:content.find('export')]:
                # Insert after last import
                imports_end = content.rfind('import ')
                if imports_end != -1:
                    newline_after_import = content.find('\n', imports_end)
                    content = content[:newline_after_import+1] + "import { InputField } from '../../../components/ui/InputField';\n" + content[newline_after_import+1:]
            
            modified = True
            
    # For textareas, just ensure they have className="form-control"
    if '<textarea' in content and 'className="form-control"' not in content:
        content = re.sub(r'<textarea\b(?![^>]*className=)', r'<textarea className="form-control"', content)
        content = re.sub(r'(<textarea\b[^>]*className=[\"\'])(.*?)([\"\'])', lambda m: m.group(1) + m.group(2) + ' form-control' + m.group(3) if 'form-control' not in m.group(2) else m.group(0), content)
        modified = True
        
    if modified:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f'Updated {os.path.basename(filepath)}')
