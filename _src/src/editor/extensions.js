// 에디터 확장 목록 (글쓰기 화면과 테스트가 같이 쓴다)
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Format } from './format.js';

export const extensions = () => [
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4] } }),
  Table.configure({ resizable: true, cellMinWidth: 60 }), TableRow, TableHeader, TableCell,
  Image.configure({ inline: false }),
  Link.configure({ openOnClick: false, autolink: true, protocols: ['http', 'https', 'mailto'] }),
  Format,
  Placeholder.configure({ placeholder: '오늘 공부한 내용을 적어 주세요' }),
];
