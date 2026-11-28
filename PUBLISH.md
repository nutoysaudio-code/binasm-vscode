# Publicación de la Extensión BinASM VS Code

## Estado Actual
- **Versión**: 1.0.1
- **Publisher**: MartinAlejandroOviedo
- **VSIX generado**: `releases/binasm-vscode-1.0.1.vsix`
- **SHA256**: 8f3ad0d042796d578e744db8138bd1811cf585154a541ada75f910a81df22b56

## Pasos para Publicar

### 1. Obtener el Personal Access Token

1. Ve a https://marketplace.visualstudio.com/manage
2. Inicia sesión con tu cuenta de Microsoft
3. En el panel de `MartinAlejandroOviedo`, ve a `Publisher Tokens`
4. Genera un nuevo token
5. **Guarda el token en un lugar seguro** - no podrás verlo de nuevo

### 2. Configurar el Token

Ejecuta este comando reemplazando `<TOKEN>` con tu token:

```bash
npm config set //vsce.azureedge.net:_authToken <TOKEN>
```

### 3. Publicar la Extensión

```bash
cd F:\extensionesVB\BinASM
vsce publish
```

## Notas Importantes

- La extensión ya fue buildeada y el VSIX está validado
- El nombre del publisher `MartinAlejandroOviedo` debe coincidir exactamente
- Si el publish falla por versión duplicada, incrementa el número en `package.json`
- El nombre de muestra "BinASM Assembly Language" evita confusión con NASM/HLASM

## Verificación Post-Publicación

1. Visita: https://marketplace.visualstudio.com/items?itemName=MartinAlejandroOviedo.binasm-vscode
2. La extensión debería aparecer listada
3. Prueba la instalación desde VS Code (Extensión -> Buscar "BinASM")