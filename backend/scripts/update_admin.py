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
    if '<input ' in content:
        # Replace <input with <InputField
        content = re.sub(r'<input\b', r'<InputField', content)
        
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
        
    if modified:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f'Updated {os.path.basename(filepath)}')
