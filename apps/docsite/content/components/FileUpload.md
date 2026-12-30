---
id: file-upload
title: FileUpload
summary: Styled drop zone exposing stable react-dropzone options and render state.
resources: []
related:
  - Button
  - Field
reference:
  component: components-fileupload
---

## Best practices

### Do

- Tell people which file types and sizes they can upload in the drop zone content, and set accept, maxSize, and maxFiles to match.
- Show clear validation feedback for rejected files; FileUpload reports rejections, but your app owns the messages.
- Show selected files and their upload status outside the drop zone, such as in a DataGrid.
- Use the drag state passed to children to update the content while people drag files over the drop zone.
- Set disabled when people can’t add files, so the drop zone can’t be activated by pointer or keyboard.

### Don't

- Put buttons, links, or other interactive controls inside the drop zone; the whole drop zone is already interactive.
- Expect FileUpload to upload files; it only collects them, so your app owns upload, progress, retry, and errors.
- Use FileUpload when you need nested controls or custom activation; use useDropzone directly instead.
