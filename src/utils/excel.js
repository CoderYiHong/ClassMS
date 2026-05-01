import * as XLSX from 'xlsx'

function isExcelFile(file) {
  return /\.xlsx$|\.xls$/i.test(file.name || '')
}

export async function readExcelRows(file) {
  if (!file || !isExcelFile(file)) {
    throw new Error('请上传 Excel 文件')
  }

  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const firstSheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[firstSheetName]
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })

  if (!rows.length) {
    throw new Error('导入数据不能为空')
  }

  return rows
}

export function mapRowsByHeader(rows, headerMap) {
  return rows.map((row) => {
    const mapped = {}
    Object.keys(headerMap).forEach((header) => {
      mapped[headerMap[header]] = row[header] ?? ''
    })
    return mapped
  })
}

export function validateImportRows(rows, config) {
  const required = config?.required || []
  const validators = config?.validators || {}
  rows.forEach((row, index) => {
    const rowNo = index + 2
    required.forEach((field) => {
      const value = row[field]
      if (value === '' || value === null || value === undefined) {
        throw new Error(`第 ${rowNo} 行缺少必填字段：${field}`)
      }
    })
    Object.keys(validators).forEach((field) => {
      const value = row[field]
      if (value === '' || value === null || value === undefined) return
      const result = validators[field](value, row)
      if (result !== true) {
        throw new Error(`第 ${rowNo} 行${result || `字段 ${field} 格式不正确`}`)
      }
    })
  })
}

export function exportToExcel(rows, columns, fileName) {
  const exportRows = rows.map((row) => {
    const out = {}
    columns.forEach((col) => {
      out[col.header] = row[col.field]
    })
    return out
  })

  const worksheet = XLSX.utils.json_to_sheet(exportRows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1')
  XLSX.writeFile(workbook, fileName)
}

export function downloadTemplate(columns, exampleRow, fileName) {
  const template = {}
  columns.forEach((col) => {
    template[col.header] = exampleRow[col.field] ?? ''
  })
  const worksheet = XLSX.utils.json_to_sheet([template])
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1')
  XLSX.writeFile(workbook, fileName)
}
