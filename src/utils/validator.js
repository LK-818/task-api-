const Joi = require('joi');
const { ValidationError } = require('./errorTypes');

const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    try {
      const data = source === 'body' ? req.body : 
                   source === 'params' ? req.params : 
                   source === 'query' ? req.query : 
                   { ...req.body, ...req.params, ...req.query };

      if (!data || Object.keys(data).length === 0) {
        if (source === 'body') {
          return next(new ValidationError('请求体不能为空'));
        }
      }

      const { error, value } = schema.validate(data, { 
        abortEarly: false,
        allowUnknown: false,
        stripUnknown: true,
        convert: true
      });

      if (error) {
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }));
        
        return next(new ValidationError('参数校验失败', errors));
      }

      if (source === 'body') {
        req.body = value;
      } else if (source === 'params') {
        req.params = value;
      } else if (source === 'query') {
        req.query = value;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

const notEmptyString = Joi.string()
  .trim()
  .pattern(/\S/)
  .messages({
    'string.base': '必须是字符串',
    'string.empty': '不能为空',
    'string.pattern.base': '不能仅包含空格'
  });

const taskSchemas = {
  create: Joi.object({
    title: notEmptyString
      .min(1)
      .max(100)
      .required()
      .messages({
        'string.base': '标题必须是字符串',
        'string.empty': '标题不能为空',
        'string.min': '标题至少1个字符',
        'string.max': '标题最多100个字符',
        'string.pattern.base': '标题不能仅包含空格',
        'any.required': '标题是必填项'
      }),
    description: Joi.string()
      .allow('')
      .allow(null)
      .max(500)
      .default('')
      .custom((value) => {
        if (value === null || value === undefined) {
          return '';
        }
        return value;
      })
      .messages({
        'string.base': '描述必须是字符串',
        'string.max': '描述最多500个字符'
      }),
    status: Joi.string()
      .valid('pending', 'in_progress', 'completed')
      .default('pending')
      .messages({
        'any.only': '状态只能是 pending、in_progress 或 completed',
        'string.base': '状态必须是字符串'
      })
  })
    .options({ stripUnknown: true })
    .messages({
      'object.unknown': '不允许的字段'
    }),

  update: Joi.object({
    title: notEmptyString
      .min(1)
      .max(100)
      .messages({
        'string.base': '标题必须是字符串',
        'string.empty': '标题不能为空',
        'string.min': '标题至少1个字符',
        'string.max': '标题最多100个字符',
        'string.pattern.base': '标题不能仅包含空格'
      }),
    description: Joi.string()
      .allow('')
      .allow(null)
      .max(500)
      .messages({
        'string.base': '描述必须是字符串',
        'string.max': '描述最多500个字符'
      }),
    status: Joi.string()
      .valid('pending', 'in_progress', 'completed')
      .messages({
        'any.only': '状态只能是 pending、in_progress 或 completed',
        'string.base': '状态必须是字符串'
      })
  })
    .min(1)
    .options({ stripUnknown: true })
    .messages({
      'object.min': '至少需要修改一个字段',
      'object.unknown': '不允许的字段'
    }),

  taskId: Joi.object({
    id: Joi.string()
      .trim()
      .uuid({ version: ['uuidv4'] })
      .required()
      .messages({
        'string.base': '任务ID必须是字符串',
        'string.guid': '任务ID格式不正确，必须是有效的UUID',
        'string.empty': '任务ID不能为空',
        'any.required': '任务ID是必填项'
      })
  }),

  query: Joi.object({
    status: Joi.string()
      .trim()
      .valid('pending', 'in_progress', 'completed')
      .optional()
      .messages({
        'any.only': '状态只能是 pending、in_progress 或 completed',
        'string.base': '状态必须是字符串'
      }),
    page: Joi.number()
      .integer()
      .min(1)
      .max(1000)
      .default(1)
      .messages({
        'number.base': '页码必须是数字',
        'number.integer': '页码必须是整数',
        'number.min': '页码必须大于0',
        'number.max': '页码最大为1000'
      }),
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(10)
      .messages({
        'number.base': '每页数量必须是数字',
        'number.integer': '每页数量必须是整数',
        'number.min': '每页数量必须大于0',
        'number.max': '每页数量最多100'
      })
  })
    .options({ stripUnknown: true })
    .messages({
      'object.unknown': '不允许的查询参数'
    })
};

module.exports = {
  validate,
  taskSchemas
};